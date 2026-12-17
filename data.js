// TIDE knowledge graph data. Tags were assigned by rule from the full text of each PDF
// (see METHOD in index.html); nothing here was tagged from memory.
// Paper rows: id|order|era|title|slug|tags|distinctive phrases|pages read
const PAPERS_RAW = `
W1|1|S|Economic Development from the Perspective of Evolutionary Economic Theory|economic-development-perspective-evolutionary-economic-theory-richard-r-nelson|nis,capab,instit,catchup,univ|evolutionary theory;neoclassical theory;institutional structures|25
W2|2|S|Impatience and Incentives: The Possibility of Industrial Policy|impatience-and-incentives-possibility-industrial-policy-wolfram-latsch|ip,nis,govsup,entre,catchup,tacit|industrial policy;late industrialization;discretionary interventions|33
W3|3|S|Foreign Direct Investment, Absorptive Capacity and Regional Innovation Capabilities: Evidence from China|foreign-direct-investment-absorptive-capacity-and-regional-innovation-capabilities-0|absorb,fdi,capab,ipr,nis,spill,rnd,tt,g_china|regional innovation;absorptive capacity;complementary assets|43
W4|4|S|The Internationalization of Firms from India: Investment, Mergers and Acquisitions|internationalization-firms-india-investment-mergers-and-acquisitions-deepak-nayyar|acq,ofdi,fdi,reforms,fossil,ev,digital,g_india,g_unitedking|indian firms;foreign acquisitions;outward foreign direct investment|35
W5|5|S|Global Value Chains and Technological Capabilities: A Framework to Study Learning and Innovation in Developing Countries|global-value-chains-and-technological-capabilities-framework-study-learning-and|gvc,capab,m_firm,upgrading|global value chains;local producers;technological capabilities|27
W6|6|S|Cycles of Creation and Destruction of Production and Technological Capabilities in Latin America|cycles-creation-and-destruction-production-and-technological-capabilities-latin-america|instit,rural,upgrading,capab,reforms,informal,prod,natres,g_chile,g_argentina,g_colombia|salmon farming;production organization;public sector|25
W7|7|S|Management Characteristics, Managerial Ownership and Innovative Efficiency in High-technology Industry|management-characteristics-managerial-ownership-and-innovative-efficiency-high|owner,m_survey,prod,g_unitedking|innovative efficiency;managerial ownership;incentive schemes|62
W8|8|S|Clusters of Management Practices, Structural Embeddedness and Firm Productivity|clusters-management-practices-structural-embeddedness-and-firm-productivity-xiaolan-fu|mgmt,prod,linkage,digital,acq,g_unitedking|management practices;structural embeddedness;network density|38
W9|9|S|Government Policy, Firm-level Capabilities, and Knowledge Linkages: An Alternative View Based on Empirical Evidence from Brazil|government-policy-firm-level-capabilities-and-knowledge-linkages-alternative-view-based|capab,nis,govsup,reforms,m_firm,linkage,m_case,fdi,g_brazil|supporting organisations;knowledge links;learning links|57
W10|10|S|Capability Building in SSA: What Difference do the Asian Drivers make?|capability-building-ssa-what-difference-do-asian-drivers-make-raphael-kaplinsky|ip,capab,natres,nis,trade,rural,g_japan|terms of trade;barriers to entry;primary products|20
W11|11|S|Old Wine in New Bottles: A Comparison of Emerging Market TNCs Today and Developed Country TNCs Thirty Years Ago|old-wine-new-bottles-comparison-emerging-market-tncs-today-and-developed-country-tncs|fdi,ofdi,reforms,owner,natres,g_china,g_india,g_singapore,g_korea|emerging markets;outward fdi;investment development path|33
W12|12|S|Dealing Sensibly with the Threat of Disruption in Trade with China|dealing-sensibly-threat-disruption-trade-china-analytics-increased-economic|imbal,employ,trade,g_china,g_us|exchange rate;current account surplus;trade deficit|43
W13|13|S|Do Intra-Country Pollution Havens Exist? FDI and Environmental Regulations in China|do-intra-country-pollution-havens-exist-fdi-and-environmental-regulations-china-jing|green,fdi,g_china|pollution havens;pollution treatment;environmental regulations|30
W14|14|S|Do Modern Technologies Work for the Rural? ICT and Rural Credit Institutions in India|do-modern-technologies-work-rural-ict-and-rural-credit-institutions-india-xiaolan-fu|digital,rural,finance,m_survey,g_india|cooperative banks;rural credit;ict penetration|40
W15|15|S|Knowledge Capital, Endogenous Growth and Regional Disparities in Productivity: Multi-level Evidences from China|knowledge-capital-endogenous-growth-and-regional-disparities-productivity-multi-level|prod,inclusion,tt,fdi,m_firm,spill,rnd,g_china|knowledge capital;regional disparities;tfp growth|40
W16|16|S|Indigenous and Foreign Innovation Efforts and Drivers of Technological Upgrading: Evidence from China|indigenous-and-foreign-innovation-efforts-and-drivers-technological-upgrading-evidence|indig,upgrading,m_firm,tt,spill,rnd,prod,catchup,owner,fdi,g_china|technical change;indigenous firms;r&d spillovers|38
W17|17|S|Science, Technology and Development: Emerging Concepts and Visions|science-technology-and-development-emerging-concepts-and-visions-luc-soete|tt,rnd,inclusion|bop innovation;appropriate innovation;industrial r&d|12
W18|18|S|Transnational Corporations from Emerging Economies and South-South FDI|transnational-corporations-emerging-economies-and-south-south-fdi-torbjorn-fredriksson|fdi,ofdi,fossil,natres,reforms,rnd,g_india,g_korea,g_brazil,g_russia|south-south fdi;southern tncs;transition economies|21
W19|19|S|Sustainability of Technology-intensive Social Innovations: The Role of Absorptive Capacity and User-orientation|sustainability-technology-intensive-social-innovations-role-absorptive-capacity-and|absorb,services,m_case,rural,digital,entre,g_india|social innovation;complementary assets;absorptive capacity|34
W20|20|S|China's Development Model: An Alternative Strategy for Technological Catch-Up|chinas-development-model-alternative-strategy-technological-catch-xielin-lu|catchup,ip,digital,acq,fdi,rnd,g_china,g_japan,g_korea|market-oriented innovation;technology outsourcing;market size|32
W21|21|S|Foreign Direct Investment and R&D: Substitutes or Complements - A Case of Indian Manufacturing After 1991 Reforms|foreign-direct-investment-and-rd-substitutes-or-complements-case-indian-manufacturing|rnd,fdi,reforms,tt,owner,g_india|technology imports;r&d intensity;fdi inflow|31
W22|22|S|When a Good Science Base is not enough to Create Competitive Industries: Lock-in and Inertia in Russian Systems of Innovation|when-good-science-base-not-enough-create-competitive-industries-lock-and-inertia|nis,rnd,reforms,instit,traj,g_russia|informal institutions;institutional inertia;s&t system|47
W23|23|S|Innovation Strategies of Three of the BRICS: Brazil, India and China - What can we Learn from Three Different Approaches?|innovation-strategies-three-brics-brazil-india-and-china-what-can-we-learn-three|trade,rnd,fdi,ipr,g_china,g_india,g_brazil|global knowledge;merchandise exports;tertiary education|29
W24|24|S|Foreign Ownership, and Learning and Innovation in the Automotive Firms in Brazil, India and South Africa: The Role of Institutions in Technological Capability Building|foreign-ownership-and-learning-and-innovation-automotive-firms-brazil-india-and-south|ev,capab,owner,instit,m_case,m_firm,catchup,rnd,trade,g_brazil,g_india,g_southafric|automotive firms;south africa;systemic pillars|47
W25|25|S|The Global Dimension of Innovation Systems and Enterprise Upgrading|global-dimension-innovation-systems-and-enterprise-upgrading-carlo-pietrobelli-and|gvc,nis,upgrading,capab,linkage,diffusion|lead firms;gvc governance;innovation systems|34
W26|26|S|A Comprehensive Model of Technological Learning: Empirical Research on Chinese Manufacturing Sector|comprehensive-model-technological-learning-empirical-research-chinese-manufacturing|capab,indig,tacit,g_china|technological learning;technology capability;learning sources|17
W27|27|S|Patterns of Multinationals' Technological Strategies in Emerging Economies: Evidences from Brazil and India|patterns-multinationals-technological-strategies-emerging-economies-evidences-brazil|fdi,nis,linkage,govsup,rnd,tacit,g_brazil,g_india|mne affiliates;capital goods;embodied technology|32
W28|28|S|FDI Knowledge Spillovers and Product Innovations of Chinese Firms|fdi-knowledge-spillovers-and-product-innovations-chinese-firms-dong-chen-jing-li-and|spill,fdi,employ,tt,m_firm,tacit,g_china|knowledge spillovers;joint ventures;foreign presence|36
W29|29|S|Path-creating Capability Accumulation across Discontinuous Policy Regimes: Findings from Forestry, Pulp and Paper Firms in Brazil|path-creating-capability-accumulation-across-discontinuous-policy-regimes-findings|capab,catchup,ip,natres,m_case,traj,g_brazil|capability accumulation;forestry pulp and paper;policy regimes|52
W30|30|S|FDI, R&D and Innovation Output in the Chinese Automobile Industry|fdi-rd-and-innovation-output-chinese-automobile-industry-chen-fang-and-pierre-mohnen|ev,rnd,fdi,trade,m_firm,owner,g_china|automobile industry;foreign-funded firms;innovation output|22
W31|31|S|Absorptive Capacity and the Benefits from Global Reservoirs of Knowledge: Evidence from a Linked China-OECD Dataset|absorptive-capacity-and-benefits-global-reservoirs-or-knowledge-evidence-linked-china|absorb,rnd,m_firm,fdi,spill,prod,catchup,tt,g_china|absorptive capacity;technical change;r&d stock|36
W32|32|S|The Impact of China's Exports on Global Manufactures Prices|impact-chinas-exports-global-manufactures-prices-xiaolan-fu-raphael-kaplinsky-and-jing|trade,compet,natres,g_china,g_us,g_japan|china exports;price competition;unit prices|35
W33|33|S|What Drives the Export Sophistication of Countries?|what-drives-export-sophistication-countries-shujin-zhu-xiaolan-fu-mingyong-lai-and-ji|instit,trade,natres,upgrading|export sophistication;institutional quality;natural resources|28
W34|34|S|Industrial Upgrading in Sub-Saharan Africa: The Competitive Impact of China on Supplier Linkage Development Potentials of Resident Asian Entrepreneurs|industrial-upgrading-sub-saharan-africa-competitive-impact-china-supplier-linkage|linkage,upgrading,entre,trade,g_china,g_taiwan,g_southafric|supplier linkage;apparel sector;local suppliers|24
W35|35|S|Foreign Direct Investment and Managerial Knowledge Spillovers Through the Diffusion of Management Practices|foreign-direct-investment-and-managerial-knowledge-spillovers-through-diffusion|mgmt,spill,fdi,diffusion,indig,prod,m_survey,linkage,govsup,g_unitedking|management practices;managerial knowledge;horizontal spillovers|40
W36|36|T|Innovation Performance and Local Embeddedness of MNE-subsidiaries: Evidence from Brazil|innovation-performance-and-local-embeddedness-mne-subsidiaries-evidence-brazil-paulo-n|govsup,linkage,ip,fdi,m_case,capab,univ,digital,acq,g_brazil|local embeddedness;innovation performance;learning links|30
W37|37|T|Differential Forms of Technological Evolution and Catch-Up: Evidence from China|differential-forms-technological-evolution-and-catch-evidence-china-fangrui-wang|catchup,nis,m_survey,traj,g_china|patterns of catch-up;technological change;incremental pattern|39
W38|38|T|Processing-trade-cum-FDI, Firm Heterogeneity and Exports of Indigenous Firms: Firm-level Evidence from Technology-intensive Industries in China|processing-trade-cum-fdi-firm-heterogeneity-and-exports-indigenous-firms-firm-level|indig,trade,fdi,m_firm,prod,spill,g_china|processing trade;indigenous firms;export performance|41
W39|39|T|Foreign Direct Investment in Pakistan: The Role of International Political Relations|foreign-direct-investment-pakistan-role-international-political-relations-muhammad|geopol,fdi,reforms,g_pakistan,g_us,g_unitedking|political relations;fdi inflows;military aid|59
W40|40|T|China and the World: Assessment and Prospect of the 'Post-Crisis' Era|china-and-world-assessment-and-prospect-post-crisis-era-angang-hu|green,reforms,energy,ip,g_china,g_us|climate change;global public goods;financial crisis|24
W41|41|T|Global Challenges from the Rapid Rise of China|global-challenges-rapid-rise-china-carl-j-dahlman|energy,geopol,natres,green,trade,g_china,g_india,g_us,g_japan|ecological footprint;global gdp;advanced economies|22
W42|42|T|An Exploration of How Chinese Companies Use Tax Havens and Offshore Financial Centres: 'Round-Tripping' or 'Capital-Augmenting' OFDI?|exploration-how-chinese-companies-use-tax-havens-and-offshore-financial-centres-round|ofdi,govsup,m_firm,g_china,g_us|tax havens;chinese ofdi;cayman islands|33
W43|43|T|Uncanny Partnership in Global Imbalances: China's Continual Accumulation of US Treasuries|uncanny-partnership-global-imbalances-chinas-continual-accumulation-us-treasuries|imbal,prod,g_china,g_us|uncanny partnership;exchange rate;american treasury|42
W44|44|T|Open Innovation in China: Policies and Practices|open-innovation-china-policies-and-practices-xiaolan-fu-and-hongru-xiong|acq,indig,catchup,univ,ipr,rnd,govsup,g_china|open innovation;indigenous innovation;outside-in process|35
W45|45|T|The Dual Role of Universities in Industrial Innovation in Emerging Economies: A Comparative Study of China and the UK|dual-role-universities-industrial-innovation-emerging-economies-comparative-study-china|univ,m_firm,diffusion,tt,m_survey,nis,rnd,g_china,g_unitedking,g_japan|role of universities;novel innovation;domestic universities|40
W46|46|T|The Impact of ICT on Agricultural Extension Services Delivery: Evidence from the Rural e-services Project in India|impact-ict-agricultural-extension-services-delivery-evidence-rural-e-services-project|rural,services,digital,m_survey,gender,g_india|extension services;mobile phone;agricultural extension|41
W47|47|T|FDI, Size, and Innovation: Influences on Firm-Level Exports in East Asia|fdi-size-and-innovation-influences-firm-level-exports-east-asia-ganeshan-wignaraja|m_firm,capab,trade,rnd,fdi,owner,m_survey,linkage,g_china,g_philippine,g_thailand|probability of exporting;technological capabilities;electronics firms|33
W48|48|T|Extending Sanjaya Lall's Explanatory Framework: Variability in Micro-level Innovation Performance, Changing Institutional Frameworks and the Mediating Role of Strategy Embeddedness|extending-sanjaya-lalls-explanatory-framework-variability-micro-level-innovation|instit,linkage,catchup,capab,natres,m_case,g_brazil|institutional frameworks;strategy embeddedness;latecomer firms|58
W49|49|T|Determinants and Impact of Outward Direct Investment from China: Evidence from a Firm-level Survey in Guangdong Province|determinants-and-impact-outward-direct-investment-china-evidence-firm-level-survey|ofdi,m_survey,owner,m_firm,fdi,g_china|overseas investment;guangdong firms;investment experience|27
W50|50|T|Multi-dimensional Complementarities and the Growth Impact of Direct Investment from China on Host Countries|multi-dimensional-complementarities-and-growth-impact-direct-investment-china-host|ofdi,natres,fdi,g_china|chinese ofdi;growth impact;host economies|32
W51|51|T|Information Sources, ICTs and Price Information in Rural Agricultural Markets|information-sources-icts-and-price-information-rural-agricultural-markets-giacomo|rural,digital,m_survey,g_ghana|price information;market information;farm producers|31
W52|52|T|Beyond the 'Creative' Side of Innovation: Exploring Outcomes of Firm-level Innovation Capability Building|beyond-creative-side-innovation-exploring-outcomes-firm-level-innovation-capability|capab,m_firm,natres,m_case,energy,catchup,g_brazil|innovation capability;capability building;latecomer firms|55
W53|53|T|Can a Lagging Country Benefit from Strengthening Intellectual Property Rights Protection to Gain Technology Spillovers from FDI?|can-lagging-country-benefit-strengthening-intellectual-property-rights-protection-gain|ipr,fdi,spill,capab,diffusion|iprs protection;lagging country;host firms|21
W54|54|T|Complementarity between Internal Knowledge Creation and External Knowledge Sourcing in Developing Countries|complementarity-between-internal-knowledge-creation-and-external-knowledge-sourcing|acq,rnd|in-house r&d;sourcing strategies;middle income countries|33
W55|55|T|Innovation and Entrepreneurship for Inclusive and Sustainable Development: 6th Annual Conference of the Academy of Innovation and Entrepreneurship Proceedings|6th-annual-conference-academy-innovation-and-entreprenership-proceedings-innovation-and|entre,inclusion,ipr,univ,m_case,tt,govsup,g_india,g_unitedking|inclusive innovation;service innovation|66
W56|56|T|Innovation and Survival of New Firms in Chinese Manufacturing, 2000-2006|innovation-and-survival-new-firms-chinese-manufacturing-2000-2006-mingqian-zhang-and|rnd,owner,g_china|firm survival;hazard rate;product innovators|44
W57|57|T|Do Institutional Quality, Economic Freedom and Entrepreneurship Impact Foreign Direct Investment in Emerging Markets?|do-institutional-quality-economic-freedom-and-entrepreneurship-impact-foreign-direct|instit,entre,fdi|institutional quality;business creation;entry density|33
W58|58|T|External Technology Base, Absorptive Capability and Innovation Performance of Technological Acquisition among Chinese Firms|external-technology-base-absorptive-capability-and-innovation-performance-technological|acq,absorb,ipr,g_china|technological acquisition;technology base;acquired technology|24
W59|59|T|Capability Accumulation and the Growth Path of Lenovo|capability-accumulation-and-growth-path-lenovo-zhongjuan-sun-wei-xie-kuanrong-tian-and|capab,acq,digital,rnd,g_china|lenovo group;capabilities accumulation;growth path|23
W60|60|T|Policy Dynamics and Institutional Dysfunctions in Public Agricultural Research and Innovation|policy-dynamics-and-institutional-dysfunctions-public-agricultural-research-and|rural,rnd,instit,entre,diffusion,inclusion,g_ghana|agricultural r&d;public agricultural research;critical actors|22
W61|61|T|NSI to IDS: From the National System of Innovation to an African National Innovation and Development System (IDS)|nsi-ids-national-system-innovation-african-national-innovation-and-development-system|nis,linkage,diffusion,instit|system of innovation;innovation and development system|38
W62|62|T|The Diffusion of Innovation in the Private Sectors in Low-income Countries (LICs): A Systematic Literature Review|diffusion-innovation-private-sectors-low-income-countries-lics-systematic-literature|diffusion,inclusion,fdi,entre,tt|diffusion of innovation;innovation in lics;private sectors|38
W63|63|T|Government Support, Innovation and Productivity in the Haidian (Beijing) District|government-support-innovation-and-productivity-haidian-beijing-district-can-huang-yilin|govsup,prod,m_survey,owner,rnd|government support;innovation expenditure;foreign funded firms|23
W64|64|T|Determinants of Firm Innovation in Indonesia: The Role of Institutions and Access to Finance|determinants-firm-innovation-indonesia-role-institutions-and-access-finance-edo|finance,instit,ipr,m_survey,g_indonesia|access to finance;institutional quality;local regulations|41
W65|65|T|The Decision and Process of Standard-setting in a Catch up Strategy for Latecomer Countries: The Cases of China and Korea|decision-and-process-standard-setting-catch-strategy-latecomer-countries-cases-china|standards,catchup,govsup,digital,m_case,ipr,traj,g_china,g_korea|latecomer countries;independent innovation;technology life cycle|26
W66|66|T|The Catch up Pattern under a Window of Opportunity: The Experience of a Grassroots Company from a Developing Country|catch-pattern-under-window-opportunity-experience-grassroots-company-developing-country|window,catchup,digital,fdi,g_korea|low end market;technology life cycle;high end|41
TH|66.5|T|Mobile Phone Diffusion and Rural Healthcare Access in India and China (doctoral thesis)|~working-paper-51-information-sources-icts-and-price-information-in-rural-agricultural-markets-3/|digital,services,diffusion,rural,m_case,m_survey,g_india,g_china|mobile phone diffusion;healthcare access|150
W67|67|T|Create or Buy? Internal vs. External Source of Innovation and Firm Productivity|create-or-buy-internal-vs-external-source-innovation-and-firm-productivity-jieun-choi|acq,prod,m_survey,g_tunisia|external innovation;innovation outsourcing;internal innovation|54
W68|68|T|Productivity Convergence and Learning by Exporting: Firm-Level Evidence from Tunisia|productivity-convergence-and-learning-exporting-firm-level-evidence-tunisia-jieun-choi|prod,trade,m_firm,capab,tt,g_tunisia|technology frontier;export status;productivity growth|85
W69|69|T|Multi-dimensional Complementarities and the Growth Impact of Direct Investment from China on Host Developing Countries|multi-dimensional-complementarities-and-growth-impact-direct-investment-china-host-0|ofdi,fdi,natres,gvc,g_china|chinese ofdi;host economies;multi-dimensional complementarities|33
W70|70|T|The Impact of China-Africa Trade on the Productivity of African Firms: Evidence from Ghana|impact-china-africa-trade-productivity-african-firms-evidence-ghana-xiaolan-fu-jun-hou|prod,trade,m_firm,capab,compet,m_survey,spill,g_ghana,g_china|tfp performance;traditional industries;impact of trade|26
W71|71|T|The Innovation Effects of ICT Adoption in Ghana|innovation-effects-ict-adoption-ghana-xiaolan-fu-and-jun-hou|digital,acq,g_ghana|ict adoption;innovation inputs;in-house innovation|22
W72|72|T|Innovation, Informality, and Firms' Growth in Low-income Countries|innovation-informality-and-firms-growth-low-income-countries|informal,entre,diffusion,absorb,m_survey,prod,g_ghana|informal firms;formal firms;informal sector|22
W73|73|T|Knowledge Transfer in MNEs in Africa: A Network Approach of Firm Survey Data from Ghana|knowledge-transfer-mnes-africa-network-approach-firm-survey-data-ghana|fdi,tt,m_survey,g_china,g_ghana||0
W74|74|T|MNEs, Local Capability Building and Development: Chinese and European MNEs in Ghana|mnes-local-capability-building-and-development-chinese-and-european-mnes-ghana|fdi,inclusion,capab,tt,mgmt,employ,m_case,gender,m_survey,digital,g_china,g_ghana|chinese mnes;european mnes;knowledge transfer|120
W75|75|T|When Do Firms Undertake International Open Innovation?|when-do-firms-undertake-international-open-innovation|acq,rnd,govsup|international openness;radical innovation;endogenous uncertainty|26
W76|76|T|MNEs' Contribution to Sustainable Energy and Development: The Case of 'Light for All' Program in Brazil|mnes-contribution-sustainable-energy-and-development-case-light-all-program-brazil|energy,fdi,services,gender,employ,rural,inclusion,govsup,g_brazil|renewable energy;access to electricity;lfa program|45
W77|77|T|Competition, Openness and Innovation in Emerging Economies: The Roles of Technology and Ownership|competition-openness-and-innovation-emerging-economies-roles-technology-and-ownership|compet,owner,trade,m_firm,prod,spill|state owned;sectoral market;herfindahl index|45
W78|78|T|Trade in Intangibles and a Global Value Chain-based View of International Trade and Global Imbalances|trade-intangibles-and-global-value-chain-based-view-international-trade-and-global|gvc,imbal,trade,acq,ipr,fdi,g_us,g_unitedking|trade in intangibles;net trade;international trade|34
W79|79|T|China: Long-Term Development Issues and Options, Past and Present|china-long-term-development-issues-and-options-past-and-present-adrian-wood|owner,inclusion,compet,prod,employ,g_china|social protection;public ownership;anti monopoly law|28
W80|80|T|Development Strategies for Middle-income Countries in a Digital World: Impacts from Trade Costs, Data and Innovation Policies|development-strategies-middle-income-countries-digital-world-impacts-trade-costs-data|ip,digital,trade,robots,prod|customer preferences;trade costs;digital technologies|37
X12|80.5|T|IDMODEL Policy Brief 1 (09/20): Kuaishou and Haate Haat|idmodel-policy-brief-1-0920|inclusion,digital,fdi|marginalised people;value creation;idmodel project|2
W81|81|T|Blue Economy and the Circuitry of the Circle|blue-economy-and-circuitry-circle-dr-syed-muntasir-mamun|circular,green,energy,g_bangla|blue economy;blue space;circular economy;ocean economy|30
W82|82|T|The Diffusion of Industrial Robots|diffusion-industrial-robots-contribution-routledge-handbook-smart-technologies|robots,diffusion,ev,employ,m_survey,g_germany,g_us,g_japan,g_korea|industrial robots;automotive industry;european manufacturing|34
X8|82.4|T|IDMODEL Policy Brief 3 (09/21): Short-video platforms and income for marginalised communities|idmodel-policy-brief-3-0921|digital,inclusion|haate haat;marginalised communities;training programme|2
X9|82.7|T|IDMODEL Policy Brief 2 (09/21): Digital technology and marginalised communities during Covid-19|idmodel-policy-brief-2-0921|digital,inclusion,m_survey,g_bangla|haate haat;digital-technology training;covid pandemic|2
W83|83|T|Digital Citizenship in Turkey|digital-citizenship-turkey|digital,gender,g_turkey|digital citizenship;social media;digital rights|54
W84|84|T|Modeling Uncertainties and Gender Differences in Entrepreneurial Decision Making|modeling-uncertainties-and-gender-differences-entrepreneurial-decision-making|gender,entre|prospect theory;decision maker;gender|48
W85|85|T|Revisiting the Relationship Between Information and Communication Technologies and Employment Growth in Ghana: Role of Formality Status|revisiting-relationship-between-information-and-communication-technologies-and|employ,digital,informal,m_survey,g_ghana|employment growth;informal enterprises;formality status|34
W86|86|T|Unveiling the Value of Technology: A Utility Theory Framework and Its Application in Technology Startups|unveiling-value-technology-utility-theory-framework-and-its-application-technology-0|startups,ipr,entre,digital|patented technology;utility theory;complementary technologies|31
W87|87|T|Competition, Openness and Innovation in China: An Integrated Firm-level Model|competition-openness-and-innovation-china-integrated-firm-level-model|compet,owner,prod,trade,m_firm,g_china|input tariff;foreign competition;wto entry|39
W88|88|T|The Impact on Innovation of Collaboration and Acquisition Sequencing|impact-innovation-collaboration-and-acquisition-sequencing|acq,ipr|sequencing patterns;collaborations and acquisitions;innovation performance|49
W89|89|T|White Paper on AI Startups by Valuation Creation|white-paper-ai-startups-valuation-creation|ai,startups,robots,g_china,g_us|value creation;top companies;ai startups|51
W90|90|I|Artificial Intelligence, Biodiversity & Energy: From a Resource-Intensive to a Symbiotic Tech|~working-paper-90-artificial-intelligence-biodiversity-energy-from-a-resource-intensive-to-a-symbiotic-tech/|bio,energy,ai,green,natres,ip,digital|energy consumption;nature inspired;energy efficiency|29
W91|91|I|Can AI Grow Green? Evidence of an Inverted-U Curve between AI, Energy Use and Emissions|~working-paper-91-can-ai-grow-green-evidence-of-an-inverted-u-curve-between-ai-energy-use-and-emissions/|energy,ai,green,robots|energy consumption;renewable energy;energy transition|27
W92|92|I|Critical Minerals & Resource Nationalism 2.0: Why the Policy is more Critical than the Mineral|~working-paper-92/|natres,green,linkage,ip,owner,energy,g_chile,g_indonesia,g_zimbabwe|critical minerals;resource nationalism;local content requirements;export restrictions|26
H2|92.5|I|Navigating the Currents of Green Hydrogen: Towards a Human Development-Centred Framework (report with UNDP)|~report-navigating-the-currents-of-green-hydrogen-towards-a-human-development-centred-framework/|h2,green,energy,justice,inclusion,natres,services,fiscal|green hydrogen;hydrogen projects;energy access|34
W93|93|I|Regional Coordination of Green Industrial Policies: What can we learn from the ASEAN Experience?|~working-paper-93/|regional,ip,green,instit,window,geopol,fdi,g_malaysia,g_singapore,g_thailand|green industrial policy;regional coordination;multilateral coordination|26
W94|94|I|Overlooked Industrialisation Opportunity? How Global South can Leverage Carbon Dioxide Removal (CDR)|~working-paper-94-overlooked-industrialisation-opportunity-how-global-south-can-leverage-carbon-dioxide-removal-cdr/|cdr,green,energy,employ,ip,rural,g_brazil,g_kenya,g_bolivia|carbon removal;durable cdr;global south|58
W95|95|I|Seizing Green Windows of Opportunity: Evidence from Cleantech Startup Value Creation|~working-paper-95-seizing-green-windows-of-opportunity-evidence-from-cleantech-startup-value-creation/|green,startups,window,energy,ev,ai,g_us,g_unitedking,g_australia|cleantech startups;cleantech unicorns;technology lifecycle|57
W96|96|I|The Regional Coordination of Industrial Policy|~working-paper-96-the-regional-coordination-of-industrial-policy/|regional,ip,instit,green,energy|regional coordination;supranational coordination;regional integration|38
W97|97|I|Attracting Quality FDI in Mexico|~working-paper-97-attracting-quality-fdi-in-mexico/|upgrading,instit,geopol,fdi,linkage,ev,ip,gvc,g_mexico,g_costarica,g_us|investment promotion;institutional architecture;fdi governance|30
W98|98|I|The Jaguar after the Tigers?|~working-paper-98-attracting-quality-fdi-in-mexico/|instit,capab,catchup,ip,tt,g_mexico,g_taiwan,g_singapore,g_korea|technological learning accelerators;design principles;pre-competitive|34
W99|99|I|For an Industrial Policy Renaissance in the Organization of Islamic Cooperation Countries|~working-paper-99-for-an-industrial-policy-renaissance-in-the-organization-of-islamic-cooperation-countries/|ip,fossil,natres,trade,instit,g_korea|oic countries;asian miracles;state intervention|27
BP|99.5|I|AI Startups Value Creation Blue Paper|~blue-paper-ai-startups-value-creation-blue-paper/|ai,startups,robots,rural,digital,g_china,g_us|embodied intelligence;scientific discovery;artificial intelligence|93
W101|101|I|Which Countries Should Stop Extracting Oil and Gas First?|~working-paper-101-which-countries-should-stop-extracting-oil-and-gas-first/|fossil,justice,green,fiscal,energy,g_canada|fossil fuel;time equity;volumetric equity;carbon intensity|29
W102|102|I|Breaking Fiscal Barriers|~working-paper-102-breaking-fiscal-barriers/|fiscal,green,energy,bio,fossil,natres,g_colombia|green fiscal rule;green investments;energy transition|35
W103|103|I|Who's in the Driver's Seat?|~working-paper-103-whos-in-the-drivers-seat/|geopol,green,ev,tt,ip,upgrading,fdi,natres,g_china,g_brazil,g_us|technology transfer;bargaining power;low carbon;green manufacturing|48
ART|103.5|I|What My Mother's Couscous Teaches Us about Green Industrial Policy (article in the OPEC Fund's 50th anniversary publication)|~amir-lebdioui-contributes-to-opec-funds-50th-anniversary-publication-what-my-mothers-couscous-teaches-us-about-green-industrial-policy/|ip,green||0
X39||R|The Diffusion of Innovation in Low Income Countries (DILIC) Survey Report|diffusion-innovation-low-income-countries-dilic-survey-report|diffusion,m_survey,informal,univ,g_ghana|informal firms;ghanaian firms;innovation activities|62
X96||R|Trade in Environmentally Sound Technologies: Implications for Developing Countries (report)|trade-environmentally-sound-technologies-implications-developing-countries|green,trade,regional,energy,reforms|environmental goods;environmentally sound technologies;environmental services|120
X103||R|Improving Urban Water Governance through Mobile Finance Innovations (collaborative report)|improving-urban-water-governance-through-mobile-finance-innovations|services,digital,finance,m_case,m_survey,entre,g_tanzania|mobile payment;urban water;dar es salaam|20
`;
// Concept rows: id|label|theme|live debate flag (editorial)
const CONCEPTS_RAW = `
catchup|Catch-up & latecomers|L|
capab|Technological capabilities & learning|L|
absorb|Absorptive capacity|L|
window|Windows of opportunity|L|
tacit|Tacit knowledge|L|
traj|Technological trajectories & path dependence|L|
indig|Indigenous innovation|L|
standards|Standard-setting|L|
upgrading|Industrial upgrading|L|
nis|Innovation systems|F|
rnd|R&D|F|
univ|University-industry collaboration|F|
owner|Ownership & state-owned firms|F|
compet|Competition & market structure|F|
mgmt|Management practices|F|
entre|Entrepreneurship|F|
instit|Institutions & institutional design|F|
finance|Finance & credit access|F|
prod|Productivity|F|
informal|Informality|F|
acq|Open innovation & external knowledge|F|
ipr|Patents & IP|F|
startups|Startups & technology valuation|F|
fdi|Foreign investment & multinationals|G|1
spill|Knowledge spillovers|G|
ofdi|Outward FDI & South-South investment|G|
trade|Trade & exports|G|
gvc|Global value chains|G|
tt|Technology transfer|G|1
diffusion|Diffusion of innovation|G|
imbal|Global imbalances|G|
linkage|Local linkages & local content|G|
ip|Industrial policy & strategy|P|1
govsup|Government support to firms|P|
regional|Regional coordination|P|1
geopol|Geopolitics & multipolarity|P|1
reforms|Liberalisation & reform|P|
fiscal|Fiscal space & rules|P|
digital|Digital technologies|D|
ai|Artificial intelligence|D|1
robots|Robots & automation|D|
rural|Rural & agricultural development|V|
employ|Employment & jobs|V|
gender|Gender|V|
services|Public services & access|V|
inclusion|Inclusion, poverty & inequality|V|
green|Green transition & environment|E|1
energy|Energy & renewables|E|
fossil|Oil, gas & fossil fuels|E|1
cdr|Carbon dioxide removal|E|1
h2|Green hydrogen|E|1
bio|Biodiversity & bio-innovation|E|
natres|Natural resources & critical minerals|E|1
ev|Automotive & electric vehicles|E|1
circular|Circular & blue economy|E|
justice|Equity & just transition|E|
m_firm|Firm-level panel data|M|
m_survey|Surveys|M|
m_case|Case studies & fieldwork|M|
g_china|China|X|
g_us|United States|X|
g_india|India|X|
g_brazil|Brazil|X|
g_ghana|Ghana|X|
g_unitedking|United Kingdom|X|
g_korea|South Korea|X|
g_japan|Japan|X|
g_singapore|Singapore|X|
g_bangla|Bangladesh|X|
g_tunisia|Tunisia|X|
g_indonesia|Indonesia|X|
g_thailand|Thailand|X|
g_taiwan|Taiwan|X|
g_southafric|South Africa|X|
g_russia|Russia|X|
g_chile|Chile|X|
g_colombia|Colombia|X|
g_mexico|Mexico|X|
g_turkey|Turkey|X|
g_germany|Germany|X|
g_philippine|Philippines|X|
g_pakistan|Pakistan|X|
g_argentina|Argentina|X|
g_tanzania|Tanzania|X|
g_canada|Canada|X|
g_costarica|Costa Rica|X|
g_australia|Australia|X|
g_kenya|Kenya|X|
g_bolivia|Bolivia|X|
g_malaysia|Malaysia|X|
g_zimbabwe|Zimbabwe|X|
`;
const THEMES = {
  L:{label:'Learning & catch-up'}, F:{label:'Innovation & the firm'}, G:{label:'FDI, trade & value chains'},
  P:{label:'State, strategy & geopolitics'}, D:{label:'Digital technologies & AI'}, V:{label:'Inclusive development'}, E:{label:'Green transition & resources'},
  M:{label:'Methods'}, X:{label:'Places'}
};
// Series are shown as depths of Oxford navy: the older the series, the shallower the tint.
const ERAS = {
  S:{label:'Lall Programme series',short:'Lall Programme',span:'WP 1-35',color:'#B3C0CF'},
  T:{label:'TMCD series',short:'TMCD',span:'WP 36-89',color:'#8496AC'},
  I:{label:'TIDE series',short:'TIDE',span:'WP 90-103',color:'#002147'},
  R:{label:'Undated reports',short:'Undated',span:'no series number',color:'#FFFFFF'}
};
if (typeof module !== 'undefined') module.exports = {PAPERS_RAW, CONCEPTS_RAW, THEMES, ERAS};
