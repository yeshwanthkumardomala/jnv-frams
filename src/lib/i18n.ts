// Interface labels in Telugu and Hindi. Machine-assisted drafts: a teacher should review them before real use.
export type Lang = 'en' | 'te' | 'hi';
const TE: Record<string, string> = {
  Home: 'హోమ్', Desk: 'డెస్క్', Duties: 'విధులు', 'Staff room': 'స్టాఫ్ రూమ్', 'MOD register': 'MOD రిజిస్టర్', Calendar: 'క్యాలెండర్', Tasks: 'పనులు', Timetable: 'టైమ్‌టేబుల్',
  People: 'వ్యక్తులు', Attendance: 'హాజరు', Hostel: 'హాస్టల్', Passes: 'పాస్‌లు', Health: 'ఆరోగ్యం', Mess: 'మెస్', 'ID cards': 'ఐడీ కార్డులు', Academics: 'విద్యా విభాగం',
  Careers: 'కెరీర్లు', Programmes: 'కార్యక్రమాలు', 'Staff desk': 'సిబ్బంది డెస్క్', Community: 'సమాజం', 'RFID attendance': 'RFID హాజరు', 'Super admin': 'సూపర్ అడ్మిన్',
  Reports: 'నివేదికలు', Audit: 'ఆడిట్', Upcoming: 'రాబోయేవి', Settings: 'సెట్టింగ్‌లు', 'My profile': 'నా ప్రొఫైల్', 'My child': 'నా బిడ్డ', 'Rooms and beds': 'గదులు, పడకలు',
  Welfare: 'సంక్షేమం', Emergency: 'అత్యవసరం', 'Medical records': 'వైద్య రికార్డులు', 'Mess planner': 'మెస్ ప్రణాళిక', Maintenance: 'నిర్వహణ', Visitors: 'సందర్శకులు',
  'Assets and labs': 'ఆస్తులు, ల్యాబ్‌లు', Library: 'గ్రంథాలయం', Classroom: 'తరగతి గది', Exams: 'పరీక్షలు', 'Early warning': 'ముందస్తు హెచ్చరిక', 'Leave and training': 'సెలవు, శిక్షణ', Returns: 'రిటర్న్స్',
  Daily: 'రోజువారీ', Students: 'విద్యార్థులు', Learning: 'అభ్యాసం', Staff: 'సిబ్బంది', Oversight: 'పర్యవేక్షణ', 'All apps': 'అన్ని యాప్‌లు', Notifications: 'నోటిఫికేషన్లు', 'Search people, passes, pages': 'వ్యక్తులు, పాస్‌లు, పేజీలను వెతకండి',
};
const HI: Record<string, string> = {
  Home: 'होम', Desk: 'डेस्क', Duties: 'ड्यूटी', 'Staff room': 'स्टाफ रूम', 'MOD register': 'MOD रजिस्टर', Calendar: 'कैलेंडर', Tasks: 'कार्य', Timetable: 'समय-सारणी',
  People: 'लोग', Attendance: 'उपस्थिति', Hostel: 'छात्रावास', Passes: 'पास', Health: 'स्वास्थ्य', Mess: 'मेस', 'ID cards': 'आईडी कार्ड', Academics: 'शैक्षणिक',
  Careers: 'करियर', Programmes: 'कार्यक्रम', 'Staff desk': 'स्टाफ डेस्क', Community: 'समुदाय', 'RFID attendance': 'RFID उपस्थिति', 'Super admin': 'सुपर एडमिन',
  Reports: 'रिपोर्ट', Audit: 'ऑडिट', Upcoming: 'आने वाले', Settings: 'सेटिंग्स', 'My profile': 'मेरी प्रोफ़ाइल', 'My child': 'मेरा बच्चा', 'Rooms and beds': 'कमरे और बिस्तर',
  Welfare: 'कल्याण', Emergency: 'आपातकाल', 'Medical records': 'चिकित्सा रिकॉर्ड', 'Mess planner': 'मेस योजना', Maintenance: 'रखरखाव', Visitors: 'आगंतुक',
  'Assets and labs': 'संपत्ति और प्रयोगशाला', Library: 'पुस्तकालय', Classroom: 'कक्षा', Exams: 'परीक्षाएँ', 'Early warning': 'पूर्व चेतावनी', 'Leave and training': 'अवकाश और प्रशिक्षण', Returns: 'रिटर्न',
  Daily: 'दैनिक', Students: 'विद्यार्थी', Learning: 'शिक्षण', Staff: 'स्टाफ', Oversight: 'निगरानी', 'All apps': 'सभी ऐप', Notifications: 'सूचनाएँ', 'Search people, passes, pages': 'लोग, पास, पेज खोजें',
};
export const tr = (lang: Lang, s: string) => (lang === 'te' ? TE[s] : lang === 'hi' ? HI[s] : undefined) || s;
export const LANGS: { id: Lang; label: string }[] = [{ id: 'en', label: 'English' }, { id: 'te', label: 'తెలుగు' }, { id: 'hi', label: 'हिन्दी' }];
