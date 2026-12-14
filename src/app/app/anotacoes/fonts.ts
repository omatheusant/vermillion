import {
  Pinyon_Script,
  Great_Vibes,
  Mrs_Saint_Delafield,
  Allura,
  Parisienne,
  La_Belle_Aurore,
  Dancing_Script,
  Caveat,
  Patrick_Hand,
  Nothing_You_Could_Do,
  Reenie_Beanie,
  Rock_Salt,
} from "next/font/google";

// Only the family used by the writing surface or the preview is fetched by the browser.
const pinyonScript = Pinyon_Script({ subsets: ["latin"], weight: "400", preload: false });
const greatVibes = Great_Vibes({ subsets: ["latin"], weight: "400", preload: false });
const mrsSaintDelafield = Mrs_Saint_Delafield({ subsets: ["latin"], weight: "400", preload: false });
const allura = Allura({ subsets: ["latin"], weight: "400", preload: false });
const parisienne = Parisienne({ subsets: ["latin"], weight: "400", preload: false });
const laBelleAurore = La_Belle_Aurore({ subsets: ["latin"], weight: "400", preload: false });
const dancingScript = Dancing_Script({ subsets: ["latin"], preload: false });
const caveat = Caveat({ subsets: ["latin"], preload: false });
const patrickHand = Patrick_Hand({ subsets: ["latin"], weight: "400", preload: false });
const nothingYouCouldDo = Nothing_You_Could_Do({ subsets: ["latin"], weight: "400", preload: false });
const reenieBeanie = Reenie_Beanie({ subsets: ["latin"], weight: "400", preload: false });
const rockSalt = Rock_Salt({ subsets: ["latin"], weight: "400", preload: false });
export const families = {
  "Pinyon Script": pinyonScript.style.fontFamily,
  "Great Vibes": greatVibes.style.fontFamily,
  "Mrs Saint Delafield": mrsSaintDelafield.style.fontFamily,
  Allura: allura.style.fontFamily,
  Parisienne: parisienne.style.fontFamily,
  "La Belle Aurore": laBelleAurore.style.fontFamily,
  "Dancing Script": dancingScript.style.fontFamily,
  Caveat: caveat.style.fontFamily,
  "Patrick Hand": patrickHand.style.fontFamily,
  "Nothing You Could Do": nothingYouCouldDo.style.fontFamily,
  "Reenie Beanie": reenieBeanie.style.fontFamily,
  "Rock Salt": rockSalt.style.fontFamily,
};
