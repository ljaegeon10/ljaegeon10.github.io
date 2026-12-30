// Every part in the game. Scores are round figures from memory of public results (Cinebench R23 for CPUs,
// 3DMark Time Spy graphics for cards): close enough to rank parts, not a reference.
// Rarity: 0 N, 1 R, 2 SR, 3 SSR, 4 UR.
export const RARITY = ['N', 'R', 'SR', 'SSR', 'UR'];
export const PARTS = [];
const add = (kind, o) => { o.kind = kind; o.id = kind + ':' + o.name.toLowerCase().replace(/[^a-z0-9.+가-힣]+/g, '-'); PARTS.push(o); return o; };
const rows = (s) => s.trim().split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('//')).map((l) => l.split('|').map((x) => x.trim()));

/* ---------- CPUs: name | year | socket | gen | cores | threads | GHz | watts at full load | single | multi | rarity | flags
   flags: k unlocked, g has graphics, x 3D V-Cache (x2: on both dies), e eDRAM
   ihs is the lid's look, by socket (see models.js) */
const INTEL = `
Pentium D 945|2006|775|c1|2|2|3.4|95|220|430|0|
Core 2 Duo E6600|2006|775|c2|2|2|2.4|65|340|660|0|
Core 2 Duo E8400|2008|775|c2|2|2|3.0|65|510|1000|0|
Core 2 Quad Q6600|2007|775|c2|4|4|2.4|105|380|1450|1|
Core 2 Quad Q9550|2008|775|c2|4|4|2.83|95|480|1850|1|
Core i3-530|2010|1156|1|2|4|2.93|73|560|1300|0|g
Core i5-750|2009|1156|1|4|4|3.2|95|570|2150|0|
Core i7-870|2009|1156|1|4|8|3.6|95|630|2900|1|
Core i7-920|2008|1366|1|4|8|2.93|130|560|2600|1|
Core i7-980X|2010|1366|1|6|12|3.6|130|690|5300|2|k
Core i3-2100|2011|1155|2|2|4|3.1|65|680|1650|0|g
Core i5-2500K|2011|1155|2|4|4|3.7|95|800|3000|1|kg
Core i7-2600K|2011|1155|2|4|8|3.8|95|840|4100|1|kg
Core i7-3960X|2011|2011|2|6|12|3.9|130|880|7000|2|k
Core i3-3220|2012|1155|3|2|4|3.3|55|750|1850|0|g
Core i5-3570K|2012|1155|3|4|4|3.8|77|880|3350|1|kg
Core i7-3770K|2012|1155|3|4|8|3.9|77|920|4550|1|kg
Core i7-4960X|2013|2011|3|6|12|4.0|130|930|7600|2|k
Core i3-4130|2013|1150|4|2|4|3.4|54|850|2100|0|g
Core i5-4690K|2014|1150|4|4|4|3.9|88|1000|3800|1|kg
Core i7-4770K|2013|1150|4|4|8|3.9|84|1010|5200|1|kg
Core i7-4790K|2014|1150|4|4|8|4.4|88|1120|5800|1|kg
Core i7-5960X|2014|2011-3|4|8|16|3.5|140|950|9800|2|k
Core i5-5675C|2015|1150|5|4|4|3.6|65|950|3600|1|kge
Core i7-5775C|2015|1150|5|4|8|3.7|65|990|5300|2|kge
Core i7-6950X|2016|2011-3|5|10|20|3.5|140|1010|13000|2|k
Core i3-6100|2015|1151|6|2|4|3.7|51|1000|2450|0|g
Core i5-6600K|2015|1151|6|4|4|3.9|91|1080|4000|0|kg
Core i7-6700K|2015|1151|6|4|8|4.2|95|1180|6000|1|kg
Core i3-7100|2017|1151|7|2|4|3.9|51|1050|2600|0|g
Core i5-7600K|2017|1151|7|4|4|4.2|91|1180|4500|0|kg
Core i7-7700K|2017|1151|7|4|8|4.5|100|1260|6600|1|kg
Core i9-7900X|2017|2066|7|10|20|4.5|190|1180|14500|2|k
Core i9-7980XE|2017|2066|7|18|36|4.4|230|1150|23000|3|k
Core i3-8100|2017|1151v2|8|4|4|3.6|65|1000|3800|0|g
Core i5-8400|2017|1151v2|8|6|6|4.0|80|1080|5900|0|g
Core i7-8700K|2017|1151v2|8|6|12|4.7|130|1290|9200|1|kg
Core i3-9100F|2019|1151v2|9|4|4|4.2|65|1130|4200|0|
Core i5-9600K|2018|1151v2|9|6|6|4.6|110|1250|7000|1|kg
Core i7-9700K|2018|1151v2|9|8|8|4.9|140|1330|9300|1|kg
Core i9-9900K|2018|1151v2|9|8|16|5.0|170|1370|12500|2|kg
Core i9-10980XE|2019|2066|10|18|36|4.8|280|1210|24500|3|k
Core i3-10100F|2020|1200|10|4|8|4.3|65|1150|5500|0|
Core i5-10400F|2020|1200|10|6|12|4.3|85|1150|7900|0|
Core i5-10600K|2020|1200|10|6|12|4.8|130|1270|9300|1|kg
Core i7-10700K|2020|1200|10|8|16|5.1|180|1350|12600|1|kg
Core i9-10900K|2020|1200|10|10|20|5.3|230|1400|15700|2|kg
Core i5-11400F|2021|1200|11|6|12|4.4|110|1400|9700|0|
Core i5-11600K|2021|1200|11|6|12|4.9|160|1520|11200|1|kg
Core i7-11700K|2021|1200|11|8|16|5.0|220|1590|14500|1|kg
Core i9-11900K|2021|1200|11|8|16|5.3|250|1680|16000|2|kg
Core i3-12100F|2022|1700|12|4|8|4.3|75|1660|8400|0|
Core i5-12400F|2022|1700|12|6|12|4.4|95|1730|12300|0|
Core i5-12600K|2021|1700|12|10|16|4.9|150|1890|17500|1|kg
Core i7-12700K|2021|1700|12|12|20|5.0|190|1950|22700|2|kg
Core i9-12900K|2021|1700|12|16|24|5.2|241|2010|27300|2|kg
Core i3-13100F|2023|1700|13|4|8|4.5|80|1750|8900|0|
Core i5-13400F|2023|1700|13|10|16|4.6|120|1790|16200|1|
Core i5-13600K|2022|1700|13|14|20|5.1|181|2010|24000|2|kg
Core i7-13700K|2022|1700|13|16|24|5.4|253|2110|30300|2|kg
Core i9-13900K|2022|1700|13|24|32|5.8|253|2250|38500|3|kg
Core i3-14100F|2024|1700|14|4|8|4.7|80|1850|9200|0|
Core i5-14400F|2024|1700|14|10|16|4.7|125|1830|16700|1|
Core i5-14600K|2023|1700|14|14|20|5.3|181|2050|24500|2|kg
Core i7-14700K|2023|1700|14|20|28|5.6|253|2160|35500|2|kg
Core i9-14900K|2023|1700|14|24|32|6.0|253|2310|39500|3|kg
Core i9-14900KS|2024|1700|14|24|32|6.2|320|2380|41000|3|kg
Core Ultra 5 245K|2024|1851|15|14|14|5.2|159|2160|25500|2|kg
Core Ultra 7 265K|2024|1851|15|20|20|5.5|250|2230|36000|2|kg
Core Ultra 9 285K|2024|1851|15|24|24|5.7|250|2370|42500|3|kg
Core Ultra 5 250K Plus|2026|1851|15|18|18|5.3|159|2200|30000|2|kg
Core Ultra 7 270K Plus|2026|1851|15|24|24|5.5|250|2300|42000|3|kg`;
const AMD = `
Ryzen 3 1200|2017|AM4|z1|4|4|3.4|65|890|3400|0|k
Ryzen 5 1600|2017|AM4|z1|6|12|3.6|65|950|6800|0|k
Ryzen 7 1700|2017|AM4|z1|8|16|3.7|65|930|7900|1|k
Ryzen 7 1800X|2017|AM4|z1|8|16|4.0|95|1010|8900|1|k
Threadripper 1950X|2017|TR4|z1|16|32|4.0|180|1010|16500|2|k
Ryzen 3 2200G|2018|AM4|z1|4|4|3.7|65|920|3700|0|kg
Ryzen 5 2600|2018|AM4|z1+|6|12|3.9|65|1010|7300|0|k
Ryzen 7 2700X|2018|AM4|z1+|8|16|4.3|105|1080|10100|1|k
Threadripper 2990WX|2018|TR4|z1+|32|64|4.2|250|1050|28500|3|k
Ryzen 3 3100|2020|AM4|z2|4|8|3.9|65|1100|5700|0|k
Ryzen 3 3300X|2020|AM4|z2|4|8|4.3|65|1250|6600|1|k
Ryzen 5 3600|2019|AM4|z2|6|12|4.2|65|1230|9300|0|k
Ryzen 7 3700X|2019|AM4|z2|8|16|4.4|88|1280|12200|1|k
Ryzen 9 3900X|2019|AM4|z2|12|24|4.6|142|1310|18500|2|k
Ryzen 9 3950X|2019|AM4|z2|16|32|4.7|142|1320|24000|2|k
Threadripper 3970X|2019|sTRX4|z2|32|64|4.5|280|1280|45000|3|k
Threadripper 3990X|2020|sTRX4|z2|64|128|4.3|280|1260|62000|4|k
Ryzen 5 5500|2022|AM4|z3|6|12|4.2|65|1400|10700|0|k
Ryzen 5 5600X|2020|AM4|z3|6|12|4.6|76|1520|11100|1|k
Ryzen 5 5600G|2021|AM4|z3|6|12|4.4|76|1450|10800|0|kg
Ryzen 7 5700X3D|2024|AM4|z3|8|16|4.1|105|1370|13000|2|x
Ryzen 7 5800X|2020|AM4|z3|8|16|4.7|142|1600|15200|1|k
Ryzen 7 5800X3D|2022|AM4|z3|8|16|4.5|105|1480|14700|3|x
Ryzen 9 5900X|2020|AM4|z3|12|24|4.8|142|1620|21500|2|k
Ryzen 9 5950X|2020|AM4|z3|16|32|4.9|142|1650|26000|2|k
Ryzen 5 7500F|2023|AM5|z4|6|12|5.0|88|1830|13800|1|k
Ryzen 5 7600X|2022|AM5|z4|6|12|5.3|142|1960|15200|1|kg
Ryzen 7 7700X|2022|AM5|z4|8|16|5.4|142|2010|19900|1|kg
Ryzen 7 7800X3D|2023|AM5|z4|8|16|5.0|90|1810|18200|3|gx
Ryzen 9 7900X|2022|AM5|z4|12|24|5.6|230|2040|29000|2|kg
Ryzen 9 7950X|2022|AM5|z4|16|32|5.7|230|2070|38500|3|kg
Ryzen 9 7950X3D|2023|AM5|z4|16|32|5.7|162|2050|36500|3|gx
Threadripper 7980X|2023|sTR5|z4|64|128|5.1|350|1950|98000|4|k
Ryzen 5 8500G|2024|AM5|z4|6|12|5.0|65|1800|12200|0|kg
Ryzen 7 8700G|2024|AM5|z4|8|16|5.1|88|1780|17800|1|kg
Ryzen 5 9600X|2024|AM5|z5|6|12|5.4|88|2180|17300|1|kg
Ryzen 7 9700X|2024|AM5|z5|8|16|5.5|88|2230|21000|2|kg
Ryzen 7 9800X3D|2024|AM5|z5|8|16|5.2|162|2090|23000|4|kgx
Ryzen 7 9850X3D|2026|AM5|z5|8|16|5.6|162|2180|23400|4|kgx
Ryzen 9 9900X|2024|AM5|z5|12|24|5.6|162|2230|33000|2|kg
Ryzen 9 9950X|2024|AM5|z5|16|32|5.7|200|2260|42500|3|kg
Ryzen 9 9950X3D|2025|AM5|z5|16|32|5.7|200|2270|42000|4|kgx
Ryzen 9 9950X3D2|2026|AM5|z5|16|32|5.6|250|2270|42500|4|kgx2
Threadripper 9980X|2025|sTR5|z5|64|128|5.4|350|2250|118000|4|k`;
for (const [brand, s] of [['Intel', INTEL], ['AMD', AMD]]) for (const r of rows(s)) {
  const [name, year, socket, gen, cores, threads, ghz, watts, st, mt, rar, flags = ''] = r;
  add('cpu', { name, brand, year: +year, socket, gen, cores: +cores, threads: +threads, ghz: +ghz, watts: +watts, st: +st, mt: +mt, rar: +rar,
    k: flags.includes('k'), igpu: flags.includes('g'), x3d: flags.includes('x2') ? 2 : flags.includes('x') ? 1 : 0, edram: flags.includes('e') });
}

/* ---------- boards: name | year | socket | class | DDR | PCIe | CPU generations it takes | rarity
   class: H two slots and next to no VRM cooling, B four slots, Z (Z and X boards) four slots and a big VRM, E the
   workstation platforms with eight */
const BOARDS = `
i865PE|2003|775|B|1|1|c1,c2|0
G31|2007|775|H|2|1|c1,c2|0
P45|2008|775|Z|2|2|c1,c2|1
H55|2010|1156|H|3|2|1|0
P55|2009|1156|Z|3|2|1|1
X58|2008|1366|E|3|2|1|2
H61|2011|1155|H|3|2|2,3|0
B75|2012|1155|B|3|3|2,3|0
Z77|2012|1155|Z|3|3|2,3|1
X79|2011|2011|E|3|3|2,3|2
H81|2013|1150|H|3|2|4|0
B85|2013|1150|B|3|3|4|0
Z97|2014|1150|Z|3|3|4,5|1
X99|2014|2011-3|E|4|3|4,5|2
H110|2015|1151|H|4|3|6,7|0
B250|2017|1151|B|4|3|6,7|0
Z270|2017|1151|Z|4|3|6,7|1
X299|2017|2066|E|4|3|7,10|2
H310|2018|1151v2|H|4|3|8,9|0
B365|2018|1151v2|B|4|3|8,9|0
Z390|2018|1151v2|Z|4|3|8,9|1
H410|2020|1200|H|4|3|10|0
B460|2020|1200|B|4|3|10|0
Z490|2020|1200|Z|4|3|10,11|1
H510|2021|1200|H|4|4|10,11|0
B560|2021|1200|B|4|4|10,11|0
Z590|2021|1200|Z|4|4|10,11|1
H610|2022|1700|H|4|4|12,13,14|0
B660|2022|1700|B|4|4|12,13,14|1
Z690|2021|1700|Z|5|5|12,13,14|2
B760|2023|1700|B|5|4|12,13,14|1
Z790|2022|1700|Z|5|5|12,13,14|2
H810|2025|1851|H|5|5|15|1
B860|2025|1851|B|5|5|15|1
Z890|2024|1851|Z|5|5|15|3
A320|2017|AM4|H|4|3|z1,z1+,z2,z3|0
B350|2017|AM4|B|4|3|z1,z1+,z2,z3|0
X370|2017|AM4|Z|4|3|z1,z1+,z2,z3|1
B450|2018|AM4|B|4|3|z1,z1+,z2,z3|0
X470|2018|AM4|Z|4|3|z1,z1+,z2,z3|1
A520|2020|AM4|H|4|3|z2,z3|0
B550|2020|AM4|B|4|4|z2,z3|1
X570|2019|AM4|Z|4|4|z1+,z2,z3|2
X399|2017|TR4|E|4|3|z1,z1+|2
TRX40|2019|sTRX4|E|4|4|z2|3
A620|2023|AM5|H|5|4|z4,z5|0
B650|2022|AM5|B|5|4|z4,z5|1
X670E|2022|AM5|Z|5|5|z4,z5|2
B850|2025|AM5|B|5|5|z4,z5|1
X870E|2024|AM5|Z|5|5|z4,z5|3
TRX50|2023|sTR5|E|5|5|z4,z5|3`;
// M.2 places by year and class: none before 2014. LGA1700 keeps its Gen5 lanes for the graphics card
const m2Of = (y, c) => (y < 2014 || (y === 2014 && c === 'B') ? 0 : c === 'H' || y === 2014 ? 1 : c === 'Z' && y >= 2019 ? 3 : 2), m2Gen = (p, c, s, name) => (name === 'Z97' ? 2 : s === '1700' || c === 'H' ? Math.min(p, 4) : p);
const CLASS = { H: { dimms: 2, x16: 1, vrm: 95 }, B: { dimms: 4, x16: 2, vrm: 185 }, Z: { dimms: 4, x16: 3, vrm: 400 }, E: { dimms: 8, x16: 4, vrm: 450 } };
for (const [name, year, socket, cls, ddr, pcie, gens, rar] of rows(BOARDS)) {
  add('board', { name, year: +year, socket, cls, ddr: +ddr, pcie: +pcie, gens: gens.split(','), rar: +rar, ...CLASS[cls], dimms: name === 'X58' ? 6 : CLASS[cls].dimms, m2: m2Of(+year, cls), m2gen: m2Gen(+pcie, cls, socket, name), sata: +year < 2005 ? 1 : +year < 2011 || name === 'H61' ? 2 : 3, brand: /^(A|AM|TR|sTR)/.test(socket) ? 'AMD' : 'Intel' });
}

/* ---------- GeForce: name | year | Time Spy | watts | VRAM GB | bandwidth GB/s | PCIe | look | length cm | slots | rarity
   A model Nvidia never made itself (no Founders Edition) has the look "plain" */
const GEFORCE = `
GTX 280|2008|520|236|1|142|2|tesla|26.7|2|0
GTX 285|2009|620|204|1|159|2|tesla|26.7|2|0
GTX 480|2010|1000|250|1.5|177|2|fermi|26.7|2|1
GTX 580|2010|1200|244|1.5|192|2|fermi5|26.7|2|1
GTX 680|2012|2100|195|2|192|3|kepler|25.4|2|1
GTX 690|2012|3800|300|4|384|3|gtx690|28|2|2
GTX 750 Ti|2014|1350|60|2|86|3|mini|14.5|2|0
GTX 780|2013|2900|250|3|288|3|titan|26.7|2|1
GTX 780 Ti|2013|3700|250|3|336|3|titan|26.7|2|1
GTX TITAN|2013|3200|250|6|288|3|titan|26.7|2|2
GTX 950|2015|1950|90|2|106|3|plain|20|2|0
GTX 960|2015|2350|120|2|112|3|plain|24|2|0
GTX 970|2014|3700|145|4|224|3|titan|26.7|2|1
GTX 980|2014|4350|165|4|224|3|titan|26.7|2|1
GTX 980 Ti|2015|5900|250|6|337|3|titan|26.7|2|2
GTX TITAN X|2015|6000|250|12|337|3|titanblack|26.7|2|2
GTX 1050|2016|1850|75|2|112|3|plain1|14.5|2|0
GTX 1050 Ti|2016|2400|75|4|112|3|plain1|14.5|2|0
GTX 1060|2016|4200|120|6|192|3|pascal|25|2|0
GTX 1070|2016|6100|150|8|256|3|pascal|26.7|2|1
GTX 1070 Ti|2017|6900|180|8|256|3|pascal|26.7|2|1
GTX 1080|2016|7600|180|8|320|3|pascal|26.7|2|1
GTX 1080 Ti|2017|10000|250|11|484|3|pascal|26.7|2|2
TITAN Xp|2017|10700|250|12|548|3|pascalblack|26.7|2|2
TITAN V|2017|12900|250|12|653|3|pascalgold|26.7|2|3
GTX 1650|2019|3650|75|4|128|3|plain1|15|2|0
GTX 1650 SUPER|2019|4750|100|4|192|3|plain|20|2|0
GTX 1660|2019|5500|120|6|192|3|plain|22|2|0
GTX 1660 SUPER|2019|6100|125|6|336|3|plain|22|2|0
GTX 1660 Ti|2019|6350|120|6|288|3|plain|22|2|1
RTX 2060|2019|7600|160|6|336|3|turing|22.9|2|1
RTX 2060 SUPER|2019|8700|175|8|448|3|turingS|22.9|2|1
RTX 2070|2018|9000|185|8|448|3|turing|22.9|2|1
RTX 2070 SUPER|2019|10100|215|8|448|3|turingS|26.7|2|1
RTX 2080|2018|10900|225|8|448|3|turing|26.7|2|2
RTX 2080 SUPER|2019|11600|250|8|496|3|turingS|26.7|2|2
RTX 2080 Ti|2018|14600|260|11|616|3|turing|26.7|2|2
TITAN RTX|2018|15500|280|24|672|3|turinggold|26.7|2|3
RTX 3050|2022|6200|130|8|224|4|plain|22|2|0
RTX 3060|2021|8750|170|12|360|4|plain|24|2|1
RTX 3060 Ti|2020|11700|200|8|448|4|ampere70|24.2|2|1
RTX 3070|2020|13700|220|8|448|4|ampere70|24.2|2|1
RTX 3070 Ti|2021|14900|290|8|608|4|ampere|26.7|2|2
RTX 3080|2020|17700|320|10|760|4|ampere|28.5|2|2
RTX 3080 Ti|2021|19800|350|12|912|4|ampere|28.5|2|3
RTX 3090|2020|20100|350|24|936|4|ampere|31.3|3|3
RTX 3090 Ti|2022|22000|450|24|1008|4|ampere|31.3|3|3
RTX 4060|2023|10600|115|8|272|4|plain|24|2|1
RTX 4060 Ti|2023|13500|160|8|288|4|ada70|24.4|2|1
RTX 4070|2023|17900|200|12|504|4|ada70|24.4|2|2
RTX 4070 SUPER|2024|21000|220|12|504|4|ada70black|24.4|2|2
RTX 4070 Ti|2023|22700|285|12|504|4|plain3|30.5|3|2
RTX 4070 Ti SUPER|2024|24200|285|16|672|4|plain3|30.5|3|2
RTX 4080|2022|28200|320|16|717|4|ada|30.4|3|3
RTX 4080 SUPER|2024|28400|320|16|736|4|adablack|30.4|3|3
RTX 4090|2022|36300|450|24|1008|4|ada|30.4|3|4
RTX 5050|2025|10300|130|8|320|5|plain|22|2|1
RTX 5060|2025|13600|145|8|448|5|plain|24|2|1
RTX 5060 Ti|2025|16300|180|16|448|5|plain|24|2|2
RTX 5070|2025|22800|250|12|672|5|blackwell70|24.2|2|2
RTX 5070 Ti|2025|27800|300|16|896|5|plain3|30.5|3|3
RTX 5080|2025|32500|360|16|960|5|blackwell|30.4|2|3
RTX 5090|2025|48000|575|32|1792|5|blackwell|30.4|2|4`;
for (const [name, year, ts, watts, vram, bw, pcie, look, len, slots, rar] of rows(GEFORCE)) {
  add('gpu', { name, brand: 'NVIDIA', year: +year, ts: +ts, watts: +watts, vram: +vram, bw: +bw, pcie: +pcie, look, len: +len, slots: +slots, rar: +rar,
    fe: !/^(plain|mini)/.test(look), sli: +year < 2018 && !/1050|1060|750|950/.test(name) });
}

/* ---------- server cards since 2016: name | year | maker | watts | VRAM | bandwidth | PCIe | look | game strength | hbm stacks | dies | rarity
   look: "card" a passive double-slot card, "low" a low-profile one, "sxm2" and up / "oam" a module that sits on its own board.
   No server card here is given a picture output: the screen has to come from somewhere else. */
const SERVER = `
Tesla P4|2016|NVIDIA|75|8|192|3|low:black|5600|0|1|0
Tesla P40|2016|NVIDIA|250|24|346|3|card:pascal|9300|0|1|1
Tesla P100|2016|NVIDIA|250|16|732|3|card:pascal|8300|4|1|1
Tesla P100 SXM2|2016|NVIDIA|300|16|732|3|sxm2|8800|4|1|2
Tesla V100|2017|NVIDIA|250|16|900|3|card:volta|11800|4|1|2
Tesla V100 SXM2|2017|NVIDIA|300|16|900|3|sxm2|12600|4|1|2
Tesla V100S|2019|NVIDIA|250|32|1134|3|card:volta|12400|4|1|2
Tesla T4|2018|NVIDIA|70|16|320|3|low:gold|6800|0|1|1
A100 PCIe|2020|NVIDIA|250|40|1555|4|card:gold|13500|6|1|3
A100 SXM4|2020|NVIDIA|400|80|2039|4|sxm4|14800|6|1|3
A40|2020|NVIDIA|300|48|696|4|card:gold|18000|0|1|2
A10|2021|NVIDIA|150|24|600|4|slim:gold|12500|0|1|2
A16|2021|NVIDIA|250|64|800|4|card:gold|5200|0|4|2
A30|2021|NVIDIA|165|24|933|4|card:gold|8200|3|1|2
A2|2021|NVIDIA|60|16|200|4|low:gold|4300|0|1|1
H100 PCIe|2022|NVIDIA|350|80|2000|5|card:hopper|13800|6|1|3
H100 SXM5|2022|NVIDIA|700|80|3350|5|sxm5|16500|6|1|4
L40|2022|NVIDIA|300|48|864|4|card:hopper|27500|0|1|3
L4|2023|NVIDIA|72|24|300|4|low:gold|11500|0|1|2
L40S|2023|NVIDIA|350|48|864|4|card:hopper|30000|0|1|3
H200 SXM5|2023|NVIDIA|700|141|4800|5|sxm5|16800|6|1|4
H200 NVL|2024|NVIDIA|600|141|4800|5|card:hopper|16000|6|1|4
B200 SXM6|2024|NVIDIA|1000|192|8000|5|sxm6|18000|8|2|4
RTX PRO 6000 Server|2025|NVIDIA|600|96|1597|5|card:hopper|46000|0|1|4
B300 SXM6|2025|NVIDIA|1400|288|8000|5|sxm6|18000|8|2|4
Rubin SXM|2026|NVIDIA|1800|288|22000|6|sxm6|20000|8|2|4
Instinct MI6|2017|AMD|150|16|224|3|slim:red|4200|0|1|0
Instinct MI8|2017|AMD|175|4|512|3|short:red|5000|4|1|0
Instinct MI25|2017|AMD|300|16|484|3|card:red|7300|2|1|1
Instinct MI50|2018|AMD|300|16|1024|4|card:red|9000|4|1|2
Instinct MI60|2018|AMD|300|32|1024|4|card:red|9400|4|1|2
Instinct MI100|2020|AMD|300|32|1229|4|card:silver|4000|4|1|2
Instinct MI250X|2021|AMD|560|128|3277|4|oam|6000|8|2|3
Instinct MI210|2022|AMD|300|64|1638|4|card:silver|4500|4|1|2
Instinct MI300X|2023|AMD|750|192|5300|5|oam|8000|8|8|4
Instinct MI325X|2024|AMD|1000|256|6000|5|oam|8000|8|8|4
Instinct MI350X|2025|AMD|1000|288|8000|5|oam|8200|8|8|4
Instinct MI355X|2025|AMD|1400|288|8000|5|oam|8200|8|8|4
Instinct MI455X|2026|AMD|1800|432|23300|6|oam|8500|12|8|4
Data Center GPU Flex 170|2022|Intel|150|16|512|4|slim:blue|8800|0|1|1
Data Center GPU Max 1100|2023|Intel|300|48|1229|5|card:blue|5000|4|1|2
Data Center GPU Max 1550|2023|Intel|600|128|3277|5|oam|6000|8|2|3`;
export const GUESSED_WATTS = ['Rubin SXM', 'Instinct MI455X'];   // no published figure found
for (const [name, year, brand, watts, vram, bw, pcie, look, ts, hbm, dies, rar] of rows(SERVER)) {
  const module = /^(sxm|oam)/.test(look);
  add('server', { name, brand, year: +year, watts: +watts, vram: +vram, bw: +bw, pcie: +pcie, look, ts: +ts, hbm: +hbm, dies: +dies, rar: +rar, module,
    len: /^low|short/.test(look) ? 16.9 : 26.7, slots: /^(low|slim)/.test(look) ? 1 : 2, form: module ? look : 'pcie' });
}

/* the board that carries four modules: comes to you once you own four of the same */
const CARRIER = { sxm2: ['SXM2 NVLink 보드', 'NVLink 2.0'], sxm4: ['HGX A100 4-GPU', 'NVLink 3'], sxm5: ['HGX H100 4-GPU', 'NVLink 4'], sxm6: ['HGX Blackwell 4-GPU', 'NVLink 5'], oam: ['OAM 4-GPU 보드', 'Infinity Fabric / Xe Link'] };
for (const [form, [name, link]] of Object.entries(CARRIER)) add('carrier', { name, form, link, rar: 4, year: { sxm2: 2016, sxm4: 2020, sxm5: 2022, sxm6: 2024, oam: 2021 }[form], brand: form === 'oam' ? 'OCP' : 'NVIDIA' });

/* ---------- memory, a kit of two sticks: name | DDR | MT/s | GB for the kit | chips a side | rarity */
for (const [name, ddr, mts, gb, chips, year, rar] of rows(`
DDR-333 512MB x2|1|333|1|8|2002|0
DDR-400 1GB x2|1|400|2|8|2003|0
DDR2-667 1GB x2|2|667|2|8|2005|0
DDR2-800 2GB x2|2|800|4|8|2006|0
DDR2-1066 2GB x2|2|1066|4|8|2008|1
DDR3-1333 2GB x2|3|1333|4|8|2009|0
DDR3-1600 4GB x2|3|1600|8|8|2011|0
DDR3-1866 8GB x2|3|1866|16|8|2013|1
DDR3-2400 8GB x2|3|2400|16|8|2014|2
DDR4-2133 4GB x2|4|2133|8|4|2015|0
DDR4-2666 8GB x2|4|2666|16|8|2017|0
DDR4-3200 8GB x2|4|3200|16|8|2019|0
DDR4-3200 16GB x2|4|3200|32|8|2020|1
DDR4-3600 16GB x2|4|3600|32|8|2020|1
DDR4-4400 8GB x2|4|4400|16|8|2020|2
DDR5-4800 8GB x2|5|4800|16|4|2021|0
DDR5-5600 16GB x2|5|5600|32|8|2023|1
DDR5-6000 16GB x2|5|6000|32|8|2023|2
DDR5-6400 32GB x2|5|6400|64|8|2024|2
DDR5-8000 24GB x2|5|8000|48|8|2024|3
DDR5-9000 CUDIMM 24GB x2|5|9000|48|8|2025|4`)) add('ram', { name, ddr: +ddr, mts: +mts, gb: +gb, chips: +chips, year: +year, rar: +rar });

/* ---------- SSDs: name | year | form (sata or m2) | PCIe generation | MB/s in one long read | MB/s in small scattered reads | TB | watts | look | rarity */
for (const [name, year, form, gen, seq, rnd, tb, watts, look, rar] of rows(`
X25-M 80GB|2008|sata|0|250|20|.08|3|alu|1
SSD 830 256GB|2011|sata|0|520|22|.256|4|black|0
840 EVO 250GB|2013|sata|0|540|32|.25|4|grey|0
850 EVO 500GB|2014|sata|0|540|38|.5|4|black|0
A400 240GB|2017|sata|0|500|24|.24|2|grey|0
MX500 1TB|2017|sata|0|560|36|1|4|alu|1
870 EVO 2TB|2021|sata|0|560|42|2|4|black|1
870 QVO 8TB|2020|sata|0|560|38|8|5|grey|2
950 PRO 512GB|2015|m2|3|2500|50|.512|6|black|1
960 EVO 500GB|2016|m2|3|3200|52|.5|6|black|0
660p 1TB|2018|m2|3|1800|50|1|4|green|0
970 EVO Plus 1TB|2019|m2|3|3500|60|1|6|black|1
WD Blue SN550 1TB|2019|m2|3|2400|45|1|4|blue|0
980 PRO 1TB|2020|m2|4|7000|75|1|7|black|1
P3 Plus 2TB|2022|m2|4|5000|58|2|6|black|1
Platinum P41 2TB|2022|m2|4|7000|88|2|7|gold|2
WD_BLACK SN850X 2TB|2022|m2|4|7300|88|2|8|black|2
990 PRO 2TB|2022|m2|4|7450|90|2|8|black|2
T700 2TB|2023|m2|5|12400|88|2|11|sink|3
T705 2TB|2024|m2|5|14500|95|2|12|sink|3
9100 PRO 8TB|2025|m2|5|14800|95|8|9|sink|4
Optane 905P 380GB|2018|m2|3|2600|230|.38|8|optane|4`)) add('ssd', { name, year: +year, form, pcie: +gen, seq: +seq, rnd: +rnd, tb: +tb, watts: +watts, look, rar: +rar });

/* ---------- hard drives, all of them SATA: name | year | rpm | MB/s | MB/s in small scattered reads | TB | watts | look | rarity */
for (const [name, year, rpm, seq, rnd, tb, watts, look, rar] of rows(`
Raptor X 150GB|2006|10000|85|.9|.15|10|window|2
Barracuda 7200.10 320GB|2006|7200|78|.5|.32|12|sea|0
Caviar Blue 500GB|2008|7200|110|.5|.5|8|blue|0
Caviar Green 2TB|2009|5400|100|.4|2|6|green|0
Caviar Black 2TB|2009|7200|138|.6|2|10|black|1
VelociRaptor 1TB|2012|10000|200|1|1|6|sink|3
WD Blue 1TB|2012|7200|150|.5|1|7|blue|0
WD Red 4TB|2013|5400|150|.5|4|5|red|1
BarraCuda 2TB|2016|7200|220|.6|2|5|sea|0
Ultrastar He8 8TB|2014|7200|205|.7|8|7|helium|2
IronWolf 8TB|2017|7200|210|.7|8|9|wolf|1
Exos X16 16TB|2019|7200|261|.7|16|10|exos|2
Exos X20 20TB|2021|7200|285|.7|20|9|exos|2
Exos 2X18 18TB|2022|7200|554|1.3|18|13|dual|3
Exos M 30TB|2025|7200|275|.7|30|10|exos|4`)) add('hdd', { name, year: +year, form: 'sata', rpm: +rpm, seq: +seq, rnd: +rnd, tb: +tb, watts: +watts, look, rar: +rar });

/* ---------- coolers: name | watts it can carry off | look | fits the workstation sockets | rarity */
for (const [name, cap, look, big, rar] of rows(`
Intel 기본 쿨러|75|stock||0
AMD Wraith|100|wraith||0
싱글 타워 120|165|tower|1|0
싱글 타워 140|195|tower14|1|1
듀얼 타워|250|dual|1|2
수랭 240|270|aio2|1|1
수랭 360|345|aio3|1|2
수랭 420|400|aio4|1|3
커스텀 수랭|520|loop|1|4`)) add('cooler', { name, cap: +cap, look, big: !!big, rar: +rar, year: 0 });

/* ---------- power supplies: name | watts | efficiency | rarity ; "srv" gives the 54 V the module boards want */
for (const [name, watts, eff, srv, rar] of rows(`
400W 정격|400|.80||0
500W Bronze|500|.85||0
650W Bronze|650|.86||0
750W Gold|750|.90||1
850W Gold|850|.90||1
1000W Platinum|1000|.92||2
1300W Platinum|1300|.92||2
1650W Titanium|1650|.94||3
3.3kW 서버 파워|3300|.94|1|3
9kW 랙 파워|9000|.96|1|4`)) add('psu', { name, watts: +watts, eff: +eff, srv: !!srv, rar: +rar, year: 0 });

export const byId = Object.fromEntries(PARTS.map((p) => [p.id, p]));
export const KINDS = {
  cpu: 'CPU', board: '메인보드', ram: '램', gpu: '그래픽카드', server: '서버 GPU', ssd: 'SSD', hdd: 'HDD', cooler: '쿨러', psu: '파워', carrier: 'GPU 보드',
};
export const SOCKET_NAME = (s) => (s === '1151v2' ? 'LGA1151 v2' : /^\d/.test(s) ? 'LGA' + s : s);
// the parts of the first build: all of them fit each other
export const STARTER = ['cpu:core-i3-2100', 'board:h61', 'ram:ddr3-1333-2gb-x2', 'gpu:gtx-750-ti', 'hdd:caviar-blue-500gb', 'cooler:intel-기본-쿨러', 'psu:400w-정격'];
