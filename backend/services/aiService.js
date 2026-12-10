const { Activity, Company, Contact, Lead, Task } = require('../models');
const ApiError = require('../utils/ApiError');

/**
 * Generates an optional LLM completion via Gemini if GEMINI_API_KEY is configured,
 * otherwise returns null so deterministic domain intelligence provides the response.
 */
async function callOptionalGemini(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
  } catch {
    return null;
  }
}

async function generateAccountSummary(companyId, currentUser) {
  const company = await Company.findById(companyId).populate('assignedTo', 'name');
  if (!company) throw new ApiError(404, 'Company not found.');

  if (
    currentUser.role === 'Sales Representative' &&
    company.assignedTo?._id?.toString() !== currentUser._id.toString()
  ) {
    throw new ApiError(403, 'Access denied for this company.');
  }

  const [activities, contacts, leads] = await Promise.all([
    Activity.find({ companyId: company._id }).sort({ occurredAt: -1 }).limit(20),
    Contact.find({ companyId: company._id }),
    Lead.find({ companyId: company._id }),
  ]);

  const counts = activities.reduce((acc, a) => {
    acc[a.eventType] = (acc[a.eventType] || 0) + 1;
    return acc;
  }, {});

  const highlights = [];
  if (counts.PRICING_VISIT) highlights.push(`visited the pricing page ${counts.PRICING_VISIT} time(s)`);
  if (counts.BROCHURE_DOWNLOAD) highlights.push(`downloaded the AureliaERP brochure (${counts.BROCHURE_DOWNLOAD}x)`);
  if (counts.CONTACT_FORM) highlights.push(`submitted ${counts.CONTACT_FORM} enquiry form(s)`);
  if (counts.PRODUCT_VISIT) highlights.push(`reviewed product capabilities (${counts.PRODUCT_VISIT}x)`);
  if (counts.REPEATED_VISIT) highlights.push(`returned across multiple sessions`);

  const activityClause =
    highlights.length > 0
      ? `${company.name} ${highlights.join(', ')}.`
      : `${company.name} has minimal tracked website engagement so far.`;

  const recommendation =
    company.intentScore >= 70
      ? `The account demonstrates High Buying Intent (${company.intentScore}/100). Prioritize immediate executive outreach to ${
          contacts[0] ? `${contacts[0].firstName} ${contacts[0].lastName} (${contacts[0].designation})` : 'decision makers'
        } with a tailored Jewellery ERP ROI proposal.`
      : company.intentScore >= 40
      ? `The account shows Medium Buying Intent (${company.intentScore}/100). Share a Karigar & RFID case study and schedule a discovery call.`
      : `The account is currently Low Intent (${company.intentScore}/100). Nurture via targeted industry campaigns before direct sales outreach.`;

  const fallbackSummary = `${activityClause} With ${contacts.length} mapped stakeholder(s) and ${leads.length} pipeline opportunity(s), ${recommendation}`;

  const llmSummary = await callOptionalGemini(
    `Summarize this B2B jewellery account in 2-3 crisp sentences for a sales rep:\nCompany: ${company.name} (${company.industry}, ${company.location}, ${company.companySize})\nIntent Score: ${company.intentScore}/100 (${company.intentTier})\nActivities: ${JSON.stringify(counts)}\nContacts: ${contacts.length}\nLeads: ${leads.length}`
  );

  return {
    companyId: company._id,
    companyName: company.name,
    intentScore: company.intentScore,
    intentTier: company.intentTier,
    provider: llmSummary ? 'gemini' : 'marketpulse-intelligence',
    summary: llmSummary || fallbackSummary,
    signals: counts,
  };
}

async function runSalesAssistant(question, currentUser) {
  if (!question || !question.trim()) {
    throw new ApiError(400, 'Please enter a question for the AI Sales Assistant.');
  }

  const companyScope =
    currentUser.role === 'Sales Representative'
      ? { isArchived: false, assignedTo: currentUser._id }
      : { isArchived: false };

  const taskScope =
    currentUser.role === 'Sales Representative' ? { assignedTo: currentUser._id } : {};

  const [topAccounts, overdueTasks, activeLeads] = await Promise.all([
    Company.find(companyScope).sort({ intentScore: -1 }).limit(5),
    Task.find({ ...taskScope, status: { $in: ['Overdue', 'Pending'] } })
      .populate('companyId', 'name')
      .sort({ dueDate: 1 })
      .limit(5),
    Lead.find({
      ...(currentUser.role === 'Sales Representative' ? { assignedTo: currentUser._id } : {}),
      status: { $in: ['Proposal', 'Negotiation', 'Qualified'] },
    })
      .populate('companyId', 'name intentScore')
      .sort({ estimatedValue: -1 })
      .limit(5),
  ]);

  const recommended = topAccounts.slice(0, 3);
  const bullets = recommended.map(
    (c, idx) =>
      `${idx + 1}. ${c.name} (${c.location}) — Intent ${c.intentScore}/100 (${c.intentTier}), Status: ${c.status}`
  );

  const fallbackAnswer = [
    `Based on live MarketPulse telemetry, prioritize these accounts today:`,
    ...(bullets.length ? bullets : ['No active accounts matched your scope yet.']),
    activeLeads.length > 0
      ? `Active late-stage deals: ${activeLeads.map((l) => `${l.companyId?.name || l.title} (${l.status})`).join(', ')}.`
      : '',
    overdueTasks.length > 0
      ? `Pending/Overdue follow-ups to clear: ${overdueTasks.map((t) => t.title).slice(0, 2).join('; ')}.`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  const llmAnswer = await callOptionalGemini(
    `You are MarketPulse AI Sales Assistant for a Jewellery ERP vendor.\nUser Role: ${currentUser.role}\nQuestion: ${question}\nTop Accounts: ${JSON.stringify(
      topAccounts.map((c) => ({ name: c.name, location: c.location, intentScore: c.intentScore, status: c.status }))
    )}\nActive Deals: ${JSON.stringify(
      activeLeads.map((l) => ({ title: l.title, status: l.status, estimatedValue: l.estimatedValue }))
    )}\nProvide a concise, actionable recommendation.`
  );

  return {
    question: question.trim(),
    provider: llmAnswer ? 'gemini' : 'marketpulse-intelligence',
    answer: llmAnswer || fallbackAnswer,
    recommendedCompanies: recommended,
  };
}

/**
 * Translates natural-language company queries into structured MongoDB search filters.
 */
async function naturalLanguageSearch(queryText, currentUser) {
  if (!queryText || !queryText.trim()) {
    throw new ApiError(400, 'Please enter a natural language search query.');
  }

  const text = queryText.trim().toLowerCase();
  const parsedFilters = {};

  if (text.includes('high intent') || text.includes('high buying intent')) {
    parsedFilters.intentTier = 'High';
  } else if (text.includes('medium intent') || text.includes('medium buying intent')) {
    parsedFilters.intentTier = 'Medium';
  } else if (text.includes('low intent')) {
    parsedFilters.intentTier = 'Low';
  }

  if (text.includes('large')) parsedFilters.companySize = 'Large';
  else if (text.includes('medium')) parsedFilters.companySize = 'Medium';
  else if (text.includes('small')) parsedFilters.companySize = 'Small';

  if (text.includes('customer')) parsedFilters.status = 'Customer';
  else if (text.includes('prospect')) parsedFilters.status = 'Prospect';

  const knownCities = ['mumbai', 'jaipur', 'surat', 'hyderabad', 'chennai', 'delhi', 'india', 'pune'];
  const matchedCity = knownCities.find((city) => text.includes(city));
  if (matchedCity) {
    parsedFilters.location = matchedCity.charAt(0).toUpperCase() + matchedCity.slice(1);
  }

  const knownIndustries = ['jewellery', 'diamond', 'manufacturing', 'wholesale', 'retail'];
  const matchedIndustry = knownIndustries.find((ind) => text.includes(ind));
  if (matchedIndustry) {
    parsedFilters.industry = matchedIndustry.charAt(0).toUpperCase() + matchedIndustry.slice(1);
  }

  const mongoFilter = { isArchived: false };
  if (currentUser.role === 'Sales Representative') {
    mongoFilter.assignedTo = currentUser._id;
  }
  if (parsedFilters.intentTier) mongoFilter.intentTier = parsedFilters.intentTier;
  if (parsedFilters.companySize) mongoFilter.companySize = parsedFilters.companySize;
  if (parsedFilters.status) mongoFilter.status = parsedFilters.status;
  if (parsedFilters.location) mongoFilter.location = new RegExp(parsedFilters.location, 'i');
  if (parsedFilters.industry) mongoFilter.industry = new RegExp(parsedFilters.industry, 'i');

  const companies = await Company.find(mongoFilter)
    .populate('assignedTo', 'name email role')
    .sort({ intentScore: -1 })
    .limit(25);

  return {
    query: queryText.trim(),
    parsedFilters,
    count: companies.length,
    companies,
  };
}

async function generateCampaignCopy({
  name = '',
  targetIndustry = 'Jewellery',
  targetLocation = 'India',
  targetCompanySizes = [],
  minIntentScore = 60,
}) {
  const sizesText = targetCompanySizes.length > 0 ? targetCompanySizes.join(' & ') : 'All-size';
  const fallbackDescription = `Targeted ABM campaign for ${sizesText} ${targetIndustry || 'Jewellery'} enterprises in ${
    targetLocation || 'key regions'
  } showing ${minIntentScore}+ buying intent. Focuses on AureliaERP's Karigar Wastage Ledger, BIS HUID compliance, and RFID Vault Inventory ROI to convert active evaluators into product demos.`;

  const llmCopy = await callOptionalGemini(
    `Write a concise 2-sentence B2B marketing campaign objective for a Jewellery ERP product.\nCampaign Name: ${name}\nIndustry: ${targetIndustry}\nLocation: ${targetLocation}\nSizes: ${sizesText}\nMin Intent Score: ${minIntentScore}`
  );

  return {
    provider: llmCopy ? 'gemini' : 'marketpulse-intelligence',
    description: llmCopy || fallbackDescription,
    suggestedSubject: `${name || 'AureliaERP'}: Cut Bullion Reconciliation Leakage for ${targetIndustry} Teams`,
  };
}

module.exports = {
  generateAccountSummary,
  runSalesAssistant,
  naturalLanguageSearch,
  generateCampaignCopy,
};
