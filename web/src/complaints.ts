import type { Detail } from '@civictrace/contracts';
export function draft(d: Detail, language: 'hi' | 'en', escalate: boolean) {
  const place = [
    d.location.address,
    `${d.location.latitude}, ${d.location.longitude}`,
  ]
    .filter(Boolean)
    .join(' · ');
  const refs = d.complaints
    .map((c) => c.reference)
    .filter(Boolean)
    .join(', ');
  const evidence = d.evidence
    .map(
      (e) =>
        `${e.capturedAt?.slice(0, 10) ?? (language === 'hi' ? 'समय अज्ञात' : 'Capture time unknown')} · ${e.id}`,
    )
    .join('\n');
  if (language === 'hi')
    return `सेवा में,\n${d.department}\n\nविषय — ${escalate ? 'लंबित शिकायत पर अनुस्मारक' : 'नागरिक समस्या की शिकायत'}\n\nमहोदय/महोदया,\n${place} पर निम्न समस्या दर्ज की गई है।\n\n${d.title}\n${d.description}\n\nसंभावित जन प्रभाव — ${d.impact}\nनागरिक समर्थक — ${d.supporters}\nदिनांक सहित साक्ष्य संदर्भ —\n${evidence}\n\nकृपया स्थान का निरीक्षण कर आवश्यक सुधार करें तथा कार्रवाई की स्थिति लिखित रूप में साझा करें।\n\nकेस — ${d.id}${refs ? '\nआधिकारिक संदर्भ — ' + refs : ''}`;
  return `To ${d.department}\n\nSubject — ${escalate ? 'Follow-up on unresolved complaint' : 'Request for inspection and repair'}\n\nDear Officer,\nI request an inspection at ${place}.\n\n${d.title}\n${d.description}\n\nPotential public impact — ${d.impact}\nSupporting citizens — ${d.supporters}\nDated evidence references —\n${evidence}\n\nPlease inspect the site, arrange corrective action and provide a written update.\n\nCivicTrace case — ${d.id}${refs ? '\nOfficial references — ' + refs : ''}`;
}
