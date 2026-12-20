import {
  Text as NativeText,
  TextInput as NativeInput,
  type TextProps,
  type TextInputProps,
} from 'react-native';
import { useAuth } from '../auth/provider';
const hindi: Record<string, string> = {
  Home: 'होम',
  Explore: 'खोजें',
  Report: 'रिपोर्ट',
  'My Activity': 'मेरी गतिविधि',
  Profile: 'प्रोफ़ाइल',
  'CIVIC REPORTING': 'नागरिक रिपोर्टिंग',
  'NEW CASE': 'नई समस्या',
  ACCOUNT: 'खाता',
  'Build a case for your neighbourhood': 'अपने पड़ोस की समस्या दर्ज करें',
  'Document local infrastructure problems and follow the evidence as your community works toward a resolution.':
    'स्थानीय समस्याओं के साक्ष्य दर्ज करें और उनके समाधान की प्रगति देखें।',
  'Email address': 'ईमेल पता',
  Password: 'पासवर्ड',
  'Sign in': 'साइन इन करें',
  'Create account': 'खाता बनाएँ',
  'Create an account': 'खाता बनाएँ',
  'Back to sign in': 'साइन इन पर लौटें',
  'Sign out': 'साइन आउट करें',
  'Signing out…': 'साइन आउट हो रहा है…',
  'Please wait…': 'प्रतीक्षा करें…',
  'Take photograph': 'फ़ोटो लें',
  'Choose photographs': 'फ़ोटो चुनें',
  Capture: 'फ़ोटो लें',
  'Close camera': 'कैमरा बंद करें',
  Category: 'श्रेणी',
  'Visible severity': 'दिखाई देने वाली गंभीरता',
  'Find similar reports': 'मिलती-जुलती रिपोर्ट खोजें',
  'Change photographs': 'फ़ोटो बदलें',
  'Add my evidence to this case': 'इस मामले में मेरे साक्ष्य जोड़ें',
  'Create a separate issue': 'अलग समस्या दर्ज करें',
  'Edit assessment': 'आकलन बदलें',
  Pothole: 'गड्ढा',
  'Damaged road': 'क्षतिग्रस्त सड़क',
  'Garbage accumulation': 'कचरे का जमाव',
  'Water leakage': 'पानी का रिसाव',
  'Broken streetlight': 'खराब स्ट्रीटलाइट',
  'Drainage problem': 'जल निकासी की समस्या',
  'Damaged footpath': 'क्षतिग्रस्त फुटपाथ',
  'Illegal dumping': 'अवैध कचरा निपटान',
  Low: 'कम',
  Moderate: 'मध्यम',
  High: 'अधिक',
  Reported: 'दर्ज',
  'Community confirmed': 'समुदाय द्वारा पुष्टि',
  'Complaint prepared': 'शिकायत तैयार',
  Submitted: 'प्रस्तुत',
  'Resolution reported': 'समाधान की सूचना',
  'Community verified': 'समुदाय द्वारा सत्यापित',
  Disputed: 'विवादित',
  Reopened: 'दोबारा खुला',
  'Dispute this resolution': 'समाधान पर आपत्ति दर्ज करें',
  'Reopen case': 'मामला फिर खोलें',
  'Search a place or issue': 'स्थान या समस्या खोजें',
  Search: 'खोजें',
  Filters: 'फ़िल्टर',
  'Filter issues': 'समस्याएँ छाँटें',
  'Show results': 'परिणाम देखें',
  All: 'सभी',
  category: 'श्रेणी',
  severity: 'गंभीरता',
  status: 'स्थिति',
  'List view': 'सूची',
  'Map view': 'मानचित्र',
  'My location': 'मेरा स्थान',
  'Close preview': 'पूर्वावलोकन बंद करें',
  'Load more cases': 'और मामले देखें',
  'No cases match this search.': 'इस खोज से कोई मामला नहीं मिला।',
  'No cases here yet.': 'अभी कोई मामला नहीं है।',
  reported: 'दर्ज किए',
  contributed: 'योगदान दिए',
  subscribed: 'सदस्यता वाले',
  'Load more': 'और देखें',
  'Updates on subscribed cases appear here.':
    'सदस्यता वाले मामलों के अपडेट यहाँ दिखेंगे।',
  'Confirm the issue still exists': 'समस्या अब भी है — पुष्टि करें',
  'Presence confirmed': 'समस्या की पुष्टि हुई',
  'Add supporting photographs': 'समर्थन में फ़ोटो जोड़ें',
  'Subscribe to updates': 'अपडेट की सदस्यता लें',
  'Unsubscribe from updates': 'सदस्यता हटाएँ',
  'View location on map': 'मानचित्र पर स्थान देखें',
  'Evidence record': 'साक्ष्य',
  Original: 'मूल',
  Supporting: 'सहायक',
  Resolution: 'समाधान',
  'Complaints and references': 'शिकायतें और संदर्भ',
  'Review resolution evidence': 'समाधान के साक्ष्य देखें',
  'Case history': 'मामले का इतिहास',
  'Share issue': 'मामला साझा करें',
  'Report inappropriate content': 'अनुचित सामग्री की सूचना दें',
  'Send moderation report': 'समीक्षा अनुरोध भेजें',
  'Describe the concern': 'आपत्ति का कारण',
  Retry: 'फिर प्रयास करें',
  'Add photographs': 'फ़ोटो जोड़ें',
  'Choose recent photographs of this issue.': 'इस समस्या की हाल की फ़ोटो चुनें।',
  'Contribute evidence': 'साक्ष्य जोड़ें',
  'COLLECTIVE EVIDENCE': 'सामुदायिक साक्ष्य',
  'SITE VERIFICATION': 'स्थल सत्यापन',
  'Has the issue been resolved?': 'क्या समस्या हल हो गई है?',
  Before: 'पहले',
  After: 'बाद में',
  'Awaiting citizen review': 'नागरिक की समीक्षा बाकी है',
  'Submit repair for review': 'मरम्मत की समीक्षा के लिए भेजें',
  Other: 'अन्य',
  'Appears resolved': 'समाधान दिखाई देता है',
  Unresolved: 'समस्या बनी हुई है',
  'Partially resolved': 'आंशिक समाधान',
  'Insufficient evidence': 'अपर्याप्त साक्ष्य',
  'Compare updated evidence': 'नए साक्ष्य की तुलना करें',
  'I confirm the site is resolved': 'मैं समाधान की पुष्टि करता हूँ',
  'Photograph the same site from the original angle. An independent citizen can confirm a proposed repair.':
    'उसी स्थान की उसी कोण से फ़ोटो लें। समाधान की पुष्टि दूसरा नागरिक कर सकता है।',
  'FORMAL COMPLAINT': 'औपचारिक शिकायत',
  'Complaint record': 'शिकायत रिकॉर्ड',
  'Prepare complaint': 'शिकायत तैयार करें',
  'Prepare escalation draft': 'अनुस्मारक तैयार करें',
  'Copy draft': 'मसौदा कॉपी करें',
  'Share draft': 'मसौदा साझा करें',
  'Save PDF': 'पीडीएफ सहेजें',
  'Share PDF': 'पीडीएफ साझा करें',
  'Open acknowledgement': 'पावती खोलें',
  'Record an official submission': 'आधिकारिक जमा का विवरण दर्ज करें',
  'Official reference number': 'आधिकारिक संदर्भ संख्या',
  'Record reference': 'संदर्भ दर्ज करें',
  'Choose acknowledgement document': 'पावती दस्तावेज़ चुनें',
  'Clear attachment': 'संलग्नक हटाएँ',
  'Display name': 'नाम',
  'Enable push updates': 'पुश सूचनाएँ चालू करें',
  'Disable push updates': 'पुश सूचनाएँ बंद करें',
  'Save offline draft': 'ऑफ़लाइन मसौदा सहेजें',
  'Restore saved draft': 'सहेजा मसौदा खोलें',
  TITLE: 'शीर्षक',
  DESCRIPTION: 'विवरण',
  IMPACT: 'प्रभाव',
  DEPARTMENT: 'विभाग',
  'Compare the photographs and history before choosing a case.':
    'मामला चुनने से पहले फ़ोटो और इतिहास की तुलना करें।',
  'No nearby matching cases were found.': 'आसपास मिलते-जुलते मामले नहीं मिले।',
  'Offline · save this report as a draft.':
    'ऑफ़लाइन · रिपोर्ट को मसौदे के रूप में सहेजें।',
};
export function useCopy() {
  const { session } = useAuth();
  const lang =
    session?.user.user_metadata.language ??
    Intl.DateTimeFormat().resolvedOptions().locale.split('-')[0];
  return (v: string) => (lang === 'hi' ? (hindi[v] ?? v) : v);
}
export function Text({ children, accessibilityLabel, ...props }: TextProps) {
  const tr = useCopy();
  const value = Array.isArray(children)
    ? children.map((child) => (typeof child === 'string' ? tr(child) : child))
    : typeof children === 'string'
      ? tr(children)
      : children;
  return (
    <NativeText
      {...props}
      accessibilityLabel={
        accessibilityLabel ? tr(accessibilityLabel) : undefined
      }
    >
      {value}
    </NativeText>
  );
}
export function TextInput({
  placeholder,
  accessibilityLabel,
  ...props
}: TextInputProps) {
  const tr = useCopy();
  return (
    <NativeInput
      {...props}
      placeholder={placeholder ? tr(placeholder) : undefined}
      accessibilityLabel={
        accessibilityLabel ? tr(accessibilityLabel) : undefined
      }
    />
  );
}
