/** "What the chart says": plain sentences that explain each house and ruler. [English, Hindi, Marathi, Kannada]. */

import { CHART_TEXT } from "./translations-chart.ts";

const AREAS = [
  "Self-reliance and personal effort", "Family, speech and savings", "Courage, skills and communication", "Home, mother and property",
  "Learning, creativity and children", "Service, problem-solving and health routines", "Partnership and dealing with the public",
  "Research, change and shared resources", "Higher study, faith, travel and fortune", "Career, reputation and responsibility",
  "Income, networks and fulfilled goals", "Foreign places, spending, rest and spirituality",
];

/** The area names are written in lower case inside a sentence; they share the capitalised translations. */
const LOWER_AREAS: [string, string, string, string][] = AREAS.flatMap((name) => {
  const row = CHART_TEXT.find((r) => r[0] === name);
  return row ? [[name[0].toLowerCase() + name.slice(1), row[1], row[2], row[3]] as [string, string, string, string]] : [];
});

export const READING_ROWS: [string, string, string, string][] = [
  ...LOWER_AREAS,
  ["your body, health and personality", "आपका शरीर, सेहत और व्यक्तित्व", "तुमचे शरीर, आरोग्य आणि व्यक्तिमत्त्व", "ನಿಮ್ಮ ದೇಹ, ಆರೋಗ್ಯ ಮತ್ತು ವ್ಯಕ್ತಿತ್ವ"],
  ["Your career is linked most closely to this area of life: {area}.", "आपका करियर जीवन के इस क्षेत्र से सबसे ज़्यादा जुड़ा है: {area}।", "तुमचे करिअर जीवनाच्या या क्षेत्राशी सर्वाधिक जोडलेले आहे: {area}.", "ನಿಮ್ಮ ವೃತ್ತಿ ಜೀವನದ ಈ ಕ್ಷೇತ್ರದೊಂದಿಗೆ ಹೆಚ್ಚು ಬೆಸೆದುಕೊಂಡಿದೆ: {area}."],
  ["Your savings are linked most closely to this area of life: {area}.", "आपकी बचत जीवन के इस क्षेत्र से सबसे ज़्यादा जुड़ी है: {area}।", "तुमची बचत जीवनाच्या या क्षेत्राशी सर्वाधिक जोडलेली आहे: {area}.", "ನಿಮ್ಮ ಉಳಿತಾಯ ಜೀವನದ ಈ ಕ್ಷೇತ್ರದೊಂದಿಗೆ ಹೆಚ್ಚು ಬೆಸೆದುಕೊಂಡಿದೆ: {area}."],
  ["Your income is linked most closely to this area of life: {area}.", "आपकी आय जीवन के इस क्षेत्र से सबसे ज़्यादा जुड़ी है: {area}।", "तुमचे उत्पन्न जीवनाच्या या क्षेत्राशी सर्वाधिक जोडलेले आहे: {area}.", "ನಿಮ್ಮ ಆದಾಯ ಜೀವನದ ಈ ಕ್ಷೇತ್ರದೊಂದಿಗೆ ಹೆಚ್ಚು ಬೆಸೆದುಕೊಂಡಿದೆ: {area}."],
  ["Your marriage and partnerships are linked most closely to this area of life: {area}.", "आपका विवाह और साझेदारी जीवन के इस क्षेत्र से सबसे ज़्यादा जुड़ी है: {area}।", "तुमचे लग्न आणि भागीदारी जीवनाच्या या क्षेत्राशी सर्वाधिक जोडलेली आहे: {area}.", "ನಿಮ್ಮ ಮದುವೆ ಮತ್ತು ಜೊತೆಗಾರಿಕೆ ಜೀವನದ ಈ ಕ್ಷೇತ್ರದೊಂದಿಗೆ ಹೆಚ್ಚು ಬೆಸೆದುಕೊಂಡಿದೆ: {area}."],
  ["Your studies and children are linked most closely to this area of life: {area}.", "आपकी पढ़ाई और संतान जीवन के इस क्षेत्र से सबसे ज़्यादा जुड़ी है: {area}।", "तुमचे शिक्षण आणि मुले जीवनाच्या या क्षेत्राशी सर्वाधिक जोडलेली आहेत: {area}.", "ನಿಮ್ಮ ವಿದ್ಯೆ ಮತ್ತು ಮಕ್ಕಳು ಜೀವನದ ಈ ಕ್ಷೇತ್ರದೊಂದಿಗೆ ಹೆಚ್ಚು ಬೆಸೆದುಕೊಂಡಿವೆ: {area}."],
  ["Your health habits are linked most closely to this area of life: {area}.", "आपकी सेहत की आदतें जीवन के इस क्षेत्र से सबसे ज़्यादा जुड़ी हैं: {area}।", "तुमच्या आरोग्याच्या सवयी जीवनाच्या या क्षेत्राशी सर्वाधिक जोडलेल्या आहेत: {area}.", "ನಿಮ್ಮ ಆರೋಗ್ಯ ಅಭ್ಯಾಸಗಳು ಜೀವನದ ಈ ಕ್ಷೇತ್ರದೊಂದಿಗೆ ಹೆಚ್ಚು ಬೆಸೆದುಕೊಂಡಿವೆ: {area}."],
  ["Your {h} house, the house of {area}, is in {s} and is ruled by {l}.", "आपका {h} भाव ({area} का भाव) {s} राशि में है और इसका स्वामी {l} है।", "तुमचा {h} भाव ({area} यांचा भाव) {s} राशीत आहे आणि त्याचा स्वामी {l} आहे.", "ನಿಮ್ಮ {h}ನೇ ಭಾವ ({area} ಭಾವ) {s} ರಾಶಿಯಲ್ಲಿದೆ, ಅದರ ಅಧಿಪತಿ {l}."],
  ["{l} is placed in your {a} house, the house of {area}.", "{l} आपके {a} भाव में है, जो {area} का भाव है।", "{l} तुमच्या {a} भावात आहे, जो {area} यांचा भाव आहे.", "{l} ನಿಮ್ಮ {a}ನೇ ಭಾವದಲ್ಲಿದ್ದಾನೆ, ಅದು {area} ಭಾವ."],
  ["{l} is in its own house here, which keeps this area steady and focused.", "{l} यहाँ अपने ही भाव में है, इससे यह क्षेत्र स्थिर और केंद्रित रहता है।", "{l} येथे स्वतःच्याच भावात आहे, त्यामुळे हे क्षेत्र स्थिर आणि केंद्रित राहते.", "{l} ಇಲ್ಲಿ ತನ್ನದೇ ಭಾವದಲ್ಲಿದ್ದಾನೆ, ಇದರಿಂದ ಈ ಕ್ಷೇತ್ರ ಸ್ಥಿರ ಮತ್ತು ಕೇಂದ್ರೀಕೃತವಾಗಿರುತ್ತದೆ."],
  ["{l} is exalted (at its strongest) there, which strengthens this.", "{l} वहाँ उच्च का (सबसे बलवान) है, इससे इसे बल मिलता है।", "{l} तेथे उच्चीचा (सर्वात बलवान) आहे, त्यामुळे बळ मिळते.", "{l} ಅಲ್ಲಿ ಉಚ್ಚನಾಗಿದ್ದಾನೆ (ಅತ್ಯಂತ ಬಲಿಷ್ಠ), ಇದರಿಂದ ಬಲ ಸಿಗುತ್ತದೆ."],
  ["{l} is placed in a harder house, so results here need extra patience.", "{l} एक कठिन भाव में है, इसलिए यहाँ फल के लिए अतिरिक्त धैर्य चाहिए।", "{l} कठीण भावात आहे, म्हणून येथे फळासाठी जास्त संयम लागतो.", "{l} ಕಠಿಣ ಭಾವದಲ್ಲಿದ್ದಾನೆ, ಆದ್ದರಿಂದ ಇಲ್ಲಿ ಫಲಕ್ಕೆ ಹೆಚ್ಚು ತಾಳ್ಮೆ ಬೇಕು."],
  ["How to read this", "इसे कैसे पढ़ें", "हे कसे वाचावे", "ಇದನ್ನು ಹೇಗೆ ಓದುವುದು"],
  ["Your chart has 12 houses, and each house covers one area of life: for example the 2nd is money and family, the 7th is marriage and partnership.", "आपकी कुंडली में 12 भाव होते हैं और हर भाव जीवन के एक क्षेत्र को दर्शाता है: जैसे दूसरा भाव धन और परिवार, सातवाँ भाव विवाह और साझेदारी।", "तुमच्या कुंडलीत 12 भाव असतात आणि प्रत्येक भाव जीवनाचे एक क्षेत्र दाखवतो: उदा. दुसरा भाव धन आणि कुटुंब, सातवा भाव लग्न आणि भागीदारी.", "ನಿಮ್ಮ ಜಾತಕದಲ್ಲಿ 12 ಭಾವಗಳಿವೆ, ಪ್ರತಿ ಭಾವ ಜೀವನದ ಒಂದು ಕ್ಷೇತ್ರವನ್ನು ತೋರಿಸುತ್ತದೆ: ಉದಾ. 2ನೇ ಭಾವ ಹಣ ಮತ್ತು ಕುಟುಂಬ, 7ನೇ ಭಾವ ಮದುವೆ ಮತ್ತು ಜೊತೆಗಾರಿಕೆ."],
  ["Every house has a ruling planet. The house where that planet sits shows which area of life that matter is tied to.", "हर भाव का एक स्वामी ग्रह होता है। वह ग्रह जिस भाव में बैठा है, उससे पता चलता है कि वह विषय जीवन के किस क्षेत्र से जुड़ा है।", "प्रत्येक भावाचा एक स्वामी ग्रह असतो. तो ग्रह ज्या भावात बसलेला असतो, त्यावरून तो विषय जीवनाच्या कोणत्या क्षेत्राशी जोडलेला आहे हे कळते.", "ಪ್ರತಿ ಭಾವಕ್ಕೂ ಒಬ್ಬ ಅಧಿಪತಿ ಗ್ರಹವಿರುತ್ತದೆ. ಆ ಗ್ರಹ ಯಾವ ಭಾವದಲ್ಲಿದೆಯೋ ಅದು ಆ ವಿಷಯ ಜೀವನದ ಯಾವ ಕ್ಷೇತ್ರದೊಂದಿಗೆ ಬೆಸೆದಿದೆ ಎಂದು ತೋರಿಸುತ್ತದೆ."],
  ["A planet that is exalted (at its strongest) or in its own sign gives good results; a weak one, or one in a hard house (6th, 8th or 12th), needs more effort.", "उच्च (सबसे बलवान) या अपनी राशि का ग्रह अच्छा फल देता है; कमज़ोर ग्रह, या कठिन भाव (6, 8 या 12) में बैठा ग्रह, ज़्यादा प्रयास माँगता है।", "उच्चीचा (सर्वात बलवान) किंवा स्वराशीचा ग्रह चांगले फळ देतो; दुर्बल ग्रह, किंवा कठीण भावात (6, 8 किंवा 12) बसलेला ग्रह, जास्त प्रयत्न मागतो.", "ಉಚ್ಚ (ಅತ್ಯಂತ ಬಲಿಷ್ಠ) ಅಥವಾ ಸ್ವಕ್ಷೇತ್ರದ ಗ್ರಹ ಒಳ್ಳೆಯ ಫಲ ನೀಡುತ್ತದೆ; ದುರ್ಬಲ ಗ್ರಹ ಅಥವಾ ಕಠಿಣ ಭಾವದಲ್ಲಿ (6, 8 ಅಥವಾ 12) ಇರುವ ಗ್ರಹಕ್ಕೆ ಹೆಚ್ಚು ಪ್ರಯತ್ನ ಬೇಕು."],
];
