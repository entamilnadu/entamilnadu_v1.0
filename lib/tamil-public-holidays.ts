/** Tamil Nadu G.O. Ms. No. 708 (Public), 11 Nov 2025, for calendar year 2026. */
export const tamilPublicHolidaySource="https://stationeryprinting.tn.gov.in/extraordinary/2025/721_Ex_II_1_2025.pdf";

export type TamilPublicHoliday={date:string;nameEn:string;nameTa:string;banksOnly?:boolean};

export const tamilPublicHolidays2026:readonly TamilPublicHoliday[]=[
 {date:"2026-01-01",nameEn:"New Year's Day",nameTa:"ஆங்கிலப் புத்தாண்டு"},
 {date:"2026-01-15",nameEn:"Pongal",nameTa:"பொங்கல்"},
 {date:"2026-01-16",nameEn:"Thiruvalluvar Day",nameTa:"திருவள்ளுவர் நாள்"},
 {date:"2026-01-17",nameEn:"Uzhavar Thirunal",nameTa:"உழவர் திருநாள்"},
 {date:"2026-01-26",nameEn:"Republic Day",nameTa:"குடியரசு நாள்"},
 {date:"2026-02-01",nameEn:"Thai Poosam",nameTa:"தைப்பூசம்"},
 {date:"2026-03-19",nameEn:"Telugu New Year's Day",nameTa:"தெலுங்கு வருடப் பிறப்பு"},
 {date:"2026-03-21",nameEn:"Ramzan (Idu’l Fitr)",nameTa:"ரம்ஜான் (ஈதுல் ஃபித்ர்)"},
 {date:"2026-03-31",nameEn:"Mahaveer Jayanthi",nameTa:"மகாவீரர் ஜெயந்தி"},
 {date:"2026-04-01",nameEn:"Annual closing of accounts",nameTa:"வங்கிகள் ஆண்டு கணக்கு முடிவு",banksOnly:true},
 {date:"2026-04-03",nameEn:"Good Friday",nameTa:"புனித வெள்ளி"},
 {date:"2026-04-14",nameEn:"Tamil New Year's Day / Dr. B.R. Ambedkar's Birthday",nameTa:"தமிழ்ப் புத்தாண்டு / டாக்டர் பி.ஆர். அம்பேத்கர் பிறந்த நாள்"},
 {date:"2026-05-01",nameEn:"May Day",nameTa:"மே நாள்"},
 {date:"2026-05-28",nameEn:"Bakrid (Idul Azha)",nameTa:"பக்ரீத் (ஈதுல் அழ்ஹா)"},
 {date:"2026-06-26",nameEn:"Muharram (Yaom-E-Shahadath)",nameTa:"மொகரம் (யவ்மே ஷஹாதத்)"},
 {date:"2026-08-15",nameEn:"Independence Day",nameTa:"சுதந்திர நாள்"},
 {date:"2026-08-26",nameEn:"Milad-un-Nabi (Prophet's Birthday)",nameTa:"மிலாதுன் நபி (நபிகள் நாயகம் பிறந்த நாள்)"},
 {date:"2026-09-04",nameEn:"Krishna Jayanthi",nameTa:"கிருஷ்ண ஜெயந்தி"},
 {date:"2026-09-14",nameEn:"Vinayakar Chathurthi",nameTa:"விநாயகர் சதுர்த்தி"},
 {date:"2026-10-02",nameEn:"Gandhi Jayanthi",nameTa:"காந்தி ஜெயந்தி"},
 {date:"2026-10-19",nameEn:"Ayutha Pooja",nameTa:"ஆயுத பூஜை"},
 {date:"2026-10-20",nameEn:"Vijaya Dasami",nameTa:"விஜயதசமி"},
 {date:"2026-11-08",nameEn:"Deepavali",nameTa:"தீபாவளி"},
 {date:"2026-12-25",nameEn:"Christmas",nameTa:"கிறிஸ்துமஸ்"}
];

export function tamilPublicHolidaysForDate(date:string):readonly TamilPublicHoliday[]{
 return tamilPublicHolidays2026.filter(holiday=>holiday.date===date);
}
