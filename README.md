# NuTeX AI Command Center

Use the dashboard to see how NuTeX uses generative AI, what it costs, and how it affects each department. Home and all seven department pages use the same SQLite planning scenario.

[Open the local dashboard](http://127.0.0.1:3000/) · [Find a dashboard view](#dashboard-views) · [Run locally](#run-locally) · [Data and calculations](#local-database)

[![NuTeX Home showing 300 employees, the department heatmap, annual software costs, AI investment to date, satisfaction, skills, tool usage, and process times](docs/screenshots/home-overview.png)](docs/screenshots/home-overview.png)

## Dashboard views

Select a department from the list on the left of Home. Every Department Profile uses the same light-blue strip for its two key figures. Use **EN / DE** in the header to switch languages. The information icons explain how to read individual metrics.

Click any screenshot below to open the full image. The previews show the November 2026 planning scenario in English at a 1440 × 900 desktop viewport. The live links open the local dashboard after [startup](#run-locally).

| Live view | What to look for | Screenshot |
| --- | --- | --- |
| [Home](http://127.0.0.1:3000/) | [Department heatmap with annual software costs and AI investment to date](http://127.0.0.1:3000/#department-metrics), plus AI satisfaction, skills, tool usage, and process times | <a href="docs/screenshots/home-overview.png"><img src="docs/screenshots/home-overview.png" alt="Home dashboard" width="220"></a> |
| [R&D](http://127.0.0.1:3000/departments/rd) | [Hours Saved / Month, process analysis, and AI error rate](http://127.0.0.1:3000/departments/rd#research-trends) | <a href="docs/screenshots/rd-detail.png"><img src="docs/screenshots/rd-detail.png" alt="R&amp;D dashboard" width="220"></a> |
| [Marketing](http://127.0.0.1:3000/departments/marketing) | [Campaign revenue and content interactions per 1,000 impressions](http://127.0.0.1:3000/departments/marketing#marketing-results) | <a href="docs/screenshots/marketing-detail.png"><img src="docs/screenshots/marketing-detail.png" alt="Marketing dashboard" width="220"></a> |
| [Sales](http://127.0.0.1:3000/departments/sales) | Department revenue and lead response time | <a href="docs/screenshots/sales-detail.png"><img src="docs/screenshots/sales-detail.png" alt="Sales dashboard" width="220"></a> |
| [Production](http://127.0.0.1:3000/departments/production) | AI Tool Usage with Siemens Opcenter APS and DELMIA MOM as options to evaluate, process analysis, output, and error rates | <a href="docs/screenshots/production-detail.png"><img src="docs/screenshots/production-detail.png" alt="Production dashboard" width="220"></a> |
| [Logistics](http://127.0.0.1:3000/departments/logistics) | Transport costs, emissions, on-time delivery, inventory forecast accuracy, and order processing time | <a href="docs/screenshots/logistics-detail.png"><img src="docs/screenshots/logistics-detail.png" alt="Logistics dashboard" width="220"></a> |
| [Purchasing](http://127.0.0.1:3000/departments/purchasing) | Purchasing cost comparison and raw-material price forecast accuracy | <a href="docs/screenshots/purchasing-detail.png"><img src="docs/screenshots/purchasing-detail.png" alt="Purchasing dashboard" width="220"></a> |
| [HR](http://127.0.0.1:3000/departments/hr) | Application screening time and job posting creation time | <a href="docs/screenshots/hr-detail.png"><img src="docs/screenshots/hr-detail.png" alt="HR dashboard" width="220"></a> |

### R&D charts

The charts follow the department profile, AI metrics, cost breakdown, and tool usage. Hours Saved / Month shows the trend in the original unit, alongside process comparisons and the AI error rate.

## Run locally

Use Node.js 24 LTS and npm. Node.js 22.12 or later in the 22.x series also works. Run these commands from the project directory.

```sh
npm ci --ignore-scripts
npm run db:migrate
npm run db:seed
npm run dev
```

Open the dashboard at [127.0.0.1:3000](http://127.0.0.1:3000). If PowerShell blocks the npm script shim, use `npm.cmd`. The install command uses the bundled SQLite binaries and skips npm's implicit native rebuild. The application reads its fonts and data locally.

If this workspace already contains a portable Node.js installation in `.local/runtime/`, activate it for the current PowerShell session.

```powershell
$nutexNode = Get-ChildItem .local/runtime/node-*/node.exe | Select-Object -First 1
$env:Path = "$($nutexNode.DirectoryName);$env:Path"
```

For a production start, run `npm run build` followed by `npm start`. If a Windows workspace volume returns `EISDIR` from `readlink`, build from a checkout on a standard local filesystem.

## Local database

SQLite defaults to `data/nutex.sqlite`. Set `SQLITE_PATH` to select a different local file for the API, migration, and seed commands.

| Table | Purpose |
| --- | --- |
| `departments` | Department identifiers and their demo status. |
| `readiness_assessments` | One score per dimension, assessment date, and scope, with an ID, source type, and UTC creation/update timestamps. A null department ID denotes a company-wide assessment. |
| `kpi_definitions` | Stable KPI key, display name, description, unit, calculation explanation, and display order. |
| `kpi_targets` | KPI target, effective date, optional department, and demo status. |
| `dashboard_reports` | Archived references and planning reports with their period, source type and bilingual department profiles. |
| `dashboard_observations` | One numeric input per report, metric, category and month. Values are tagged as reported, chart estimates or modeled. |

The phase migration preserves the previous IDs, scores, scopes, and data sources. It assigns migration-time timestamps to rows that predate timestamp tracking. Legacy AI Literacy observations remain available as supporting data for People & Skills. Business Value has its own assessment key.

The seed imports the [planning scenario](scripts/dashboard-scenario.ts), the [archived screenshot reports](scripts/dashboard-data.ts), and the existing readiness data. Rerunning it updates the values of existing scenario inputs tagged as modeled, preserves other observations, and avoids duplicates. The dashboard reads the `scenario-*` reports for November 2026.

### NuTeX planning scenario

NuTeX has 300 employees in the planning scenario, including 30 in HR. The remaining 270 are allocated in proportion to the department sizes in the Home reference and rounded to whole employees. The dashboard labels the figures as scenario data. The US dollar amounts are planning inputs or values derived from them.

| Department | Staff | Active Gen AI users | AI software per month | AI investment to date | Hours saved per month |
| --- | ---: | ---: | ---: | ---: | ---: |
| R&D | 36 | 31 | $1,170 | $21,000 | 45 |
| Marketing | 27 | 19 | $1,180 | $14,000 | 120 |
| Sales | 41 | 31 | $1,340 | $16,800 | 55 |
| Production | 99 | 54 | $1,690 | $44,000 | 140 |
| Logistics | 40 | 28 | $880 | $17,200 | 65 |
| Purchasing | 27 | 19 | $810 | $13,000 | 40 |
| HR | 30 | 18 | $700 | $11,100 | 46 |
| **Total** | **300** | **200** | **$7,770** | **$137,100** | **511** |

- Gen AI usage divides 200 active users by 300 staff. Tool usage uses the same headcount denominator per view and permits overlap between tools. Claude has 150 modeled users, allocated at roughly half of each department and rounded to whole people. The company satisfaction score uses all 168 modeled responses. Skill shares use the modeled counts at each skill level.
- Heatmap colors use the displayed whole percentages. Gen AI usage is green at 70% and above, yellow from 60% through 69%, and red below 60%. For Hours Saved, each value is the department’s share of NuTeX’s 511 saved hours per month. Red marks shares below 5%, yellow marks 5% through 15%, and green marks shares above 15%. The two cost columns split their ranges into three equal bands and mark smaller shares green.
- Home shows $93,240 in annualized software costs, based on $7,770 in recurring monthly costs. First-year AI costs total $230,340 when the one-time investments are included. The investment column shows the cumulative $137,100 invested to date in the scenario.
- Paid seat assumptions use USD list prices of $20 for ChatGPT Business and $30 for the Microsoft 365 Copilot add-on, based on annual billing. [OpenAI Business Pricing](https://openai.com/business/pricing/) · [Microsoft 365 Copilot Pricing](https://www.microsoft.com/en-us/copilot/solutions/enterprise)
- The modeled value of freed labor capacity is saved hours multiplied by loaded labor rates of $35–$55 by department. The scenario rates cover assumed employer costs and role mix. US textile wage data provide a base-wage benchmark. [BLS Textile Mills Earnings](https://www.bls.gov/iag/Tgs/iag313.htm)
- Purchasing applies both sets of unit prices to the same order quantities. The monthly difference is $17,280, from $670,700 to $653,420. The department is at `/departments/purchasing`. The previous link redirects there.
- Marketing shows monthly campaign revenue from December 2025 to November 2026. The planning series uses the labeled November value of $610,000 and approximate readings for earlier points. The displayed change compares November with December 2025.
- Content Interactions converts the rates from the supplied Marketing chart to whole interactions per 1,000 impressions. Earlier points are approximate readings. The final points are 44 for AI-assisted content and 30 for other content. Recorded absolute counts take precedence when present in SQLite.
- Sales revenue covers its managed account portfolio.
- Production lists Siemens Opcenter APS for planning and scheduling and DELMIA MOM for production and quality management under **Tools to evaluate**. Its usage rates come from the planning scenario. [Siemens Opcenter APS](https://www.siemens.com/en-us/products/opcenter/advanced-planning-scheduling-aps/) · [Dassault Systèmes DELMIA MOM](https://www.3ds.com/products/delmia/manufacturing-operations/manufacturing-operations-management)
- Logistics models 41,000 dedicated line-haul miles at $2.55 per mile plus separately billed last-mile, warehouse energy, handling, and administrative costs. The components and trend both yield $136,850 for November. Route savings compare 45,000 and 41,000 miles at the same rate. The carrier rate uses the US trucking operating-cost benchmark as an anchor. CO₂ uses 1.298 kilograms per vehicle-mile for medium and heavy freight trucks. Delivery punctuality uses order counts. Inventory forecast accuracy is 100% minus weighted absolute percentage error, floored at zero. [ATRI Operational Costs of Trucking](https://truckingresearch.org/about-atri/atri-research/operational-costs-of-trucking/) · [EPA 2025 Emission Factors, Table 8](https://www.epa.gov/system/files/documents/2025-01/ghg-emission-factors-hub-2025.pdf)

To generate a future migration after a schema change, run `npm run db:generate -- --name <name>`, then `npm run db:migrate`.

## Readiness API and scoring

`GET /api/readiness` reads the latest company-wide assessment period (`assessedOn`) from SQLite. It returns the four dimensions, descriptions, calculation metadata, targets effective on that date, and measurement source information (`simulated`, `operational`, or `mixed`). It also returns the management interpretation when all four dimensions are available.

The overall score uses the **temporary demo assumption of equal weights**. It is the arithmetic mean of the four 0–100 scores, rounded to a whole point.

```text
round((78 + 72 + 76 + 70) / 4) = 74
```

The percent display represents points out of 100. The change compares the rounded scores of the latest two assessment periods when both contain all four dimensions. The previous simulated period scores 70, giving +4 percentage points. A missing score makes the period's overall score and management interpretation unavailable. An unset target is returned as `null`. A missing or unreadable database produces HTTP 503.

The management rule selects the lowest dimension score and resolves ties by dashboard order. It describes the gap to the configured target, when available, and picks an action from a fixed list for that dimension. The insight panel labels interpretations based on simulated values or targets.

## Checks

```sh
npm test
npm run typecheck
```

Vitest covers readiness scoring, migration, repeatable seeding, and reconciliation of scenario denominators, costs, savings and transport calculations.
