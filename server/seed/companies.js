import Company from "../models/Company.js";

export async function seedCompanies() {
  const data = [
    { name: "INDIES TECHNOLOGIES PVT LTD", website: "https://indiestechnologies.com", location: "Bangalore", estd: 2016 },
    { name: "BENKI TECHNOLOGIES PVT LTD", website: "https://benkitechnologies.com", location: "Bangalore", estd: 2018 },
    { name: "FAUXIQ TECHNOLOGIES PVT LTD", website: "https://www.fauxtex.com", location: "Bangalore", estd: 2018 },
    { name: "NAYAGARA TECHNOLOGIES LTD", website: "https://www.nyforge.net", location: "Bangalore, UK", estd: 1994 },
    { name: "TARGET CORPORATE SERVICES PVT LTD", website: "https://www.targtek.com", location: "Bangalore, US", estd: 2015 },
    { name: "ASICS TECHNOLOGIES PVT LTD", website: "https://www.ascetec.com", location: "Hyderabad, Singapore", estd: 2011 },
    { name: "TECHPINNACLE BIT SOLUTIONS PVT LTD", website: "https://www.techapso.com", location: "Hyderabad, UK", estd: 2016 },
    { name: "TECHSOURCE EMERGING INFO TECHNOLOGIES PVT LTD", website: "https://www.techsourcenow.com", location: "Bangalore", estd: 2003 },
    { name: "UNIVERSUS INFOTECH PVT LTD", website: "https://www.universuri.com", location: "Chennai", estd: 2013 }
  ];

  for (const c of data) {
    await Company.updateOne(
      { name: c.name },
      { $setOnInsert: c },
      { upsert: true }
    );
  }

  console.log("✅ Companies seeded");
}
