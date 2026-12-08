# Master requirements baseline — Mission ANTARIKSH

Generated 2026-12-05 from `src/data/mission-antariksh/requirements.ts` by `scripts/mission-antariksh-docs.mts`. Source: Invitation for Expression of Interest [EoI] for End-to-End Realization of Mission ANTARIKSH, Ref. EoI No. 02/2026-27, 26 November 2026 (35 pages).

196 requirements. Engineering and work requirements are kept separate from bid-process and bidder-evaluation items by `kind`. Bidder eligibility and evaluation items are never marked satisfied: their status is "Bidder evidence (private)".

## Requirement coverage report (before and alongside implementation)

| Status | Count |
|---|---|
| Implemented & tested | 40 |
| Visualised | 20 |
| Documented | 55 |
| Planned | 1 |
| Bid process (not a demonstrator item) | 51 |
| Bidder evidence (private) | 29 |

### Page coverage

| Page | Requirements |
|---|---|
| 1 | MA-INT-00, MA-ADM-01, MA-ADM-02, MA-ADM-03 |
| 2 | MA-ADM-02, MA-ADM-04, MA-ADM-05, MA-ADM-06, MA-ADM-07, MA-ADM-I01 |
| 3 | MA-ADM-I02, MA-ADM-I03, MA-ADM-I04, MA-ADM-I05, MA-ADM-I06, MA-ADM-I07, MA-ADM-I08, MA-ADM-I09, MA-ADM-I10, MA-ADM-I11, MA-ADM-I12, MA-ADM-I13, MA-ADM-I14, MA-ADM-I15 |
| 4 | MA-ADM-I16, MA-ADM-I17, MA-ADM-C-a, MA-ADM-C-b, MA-ADM-C-c, MA-ADM-C-d, MA-ADM-C-e, MA-ADM-C-f |
| 5 | MA-ADM-C-f, MA-ADM-C-g, MA-ADM-C-h, MA-ADM-C-i |
| 6 | MA-DATE-01, MA-DATE-02, MA-DATE-03, MA-DATE-04, MA-DATE-05, MA-ADM-08 |
| 7 | MA-SRC-01 |
| 8 | MA-SRC-02 |
| 9 | MA-INT-1.1, MA-INT-1.2, MA-INT-1.3, MA-INT-1.4, MA-INT-1.5, MA-INT-1.6a, MA-INT-1.6b, MA-INT-1.6c, MA-INT-1.6d, MA-OBJ-2a |
| 10 | MA-OBJ-2a, MA-OBJ-2b, MA-OBJ-2c, MA-OBJ-2d |
| 11 | MA-PROC-01, MA-PROC-02, MA-PROC-03 |
| 12 | MA-SOW-00, MA-SOW-H1, MA-SOW-H2, MA-SOW-H3, MA-SOW-H4, MA-SOW-H5, MA-SOW-H6, MA-SOW-H7, MA-SOW-V1, MA-SOW-V2, MA-SOW-V3, MA-SOW-V4, MA-SOW-V5, MA-SOW-V6, MA-SOW-V7, MA-SOW-V8 |
| 13 | MA-SOW-V8, MA-TOT-01, MA-TOT-02, MA-QOW-01, MA-QOW-02, MA-QOW-03, MA-RES-01, MA-RES-02 |
| 14 | MA-V8A-a, MA-V8A-b, MA-V8A-c, MA-V8A-d, MA-V8A-e, MA-V8A-f, MA-V8A-g, MA-V8A-h, MA-V8A-i, MA-V8A-j, MA-V8A-k |
| 15 | MA-V8A-l, MA-V8A-m, MA-V8A-n, MA-V8A-o, MA-V8A-p, MA-V8A-q, MA-V8A-r, MA-V8A-s, MA-V8A-t, MA-H8B-a, MA-H8B-b, MA-H8B-c, MA-H8B-d, MA-H8B-e, MA-H8B-f, MA-H8B-g, MA-H8B-h, MA-H8B-i, MA-H8B-j |
| 16 | MA-H8B-k, MA-EVAL-1, MA-EVAL-1a |
| 17 | MA-EVAL-1, MA-EVAL-1a, MA-EVAL-1b, MA-EVAL-1c, MA-EVAL-1d |
| 18 | MA-EVAL-1, MA-EVAL-2, MA-EVAL-2a, MA-EVAL-2b |
| 19 | MA-EVAL-2, MA-EVAL-2c, MA-EVAL-2d |
| 20 | MA-EVAL-3, MA-EVAL-T |
| 21 | MA-ELIG-00, MA-ELIG-a, MA-ELIG-b, MA-ELIG-c, MA-ELIG-d, MA-ELIG-e, MA-EP-a, MA-EP-b, MA-EP-c, MA-EP-d |
| 22 | MA-EP-e, MA-EP-f, MA-EP-g, MA-EP-h, MA-FORM-A |
| 23 | MA-FORM-B |
| 24 | MA-FORM-B |
| 25 | MA-FORM-C |
| 26 | MA-FORM-D |
| 27 | MA-FORM-D, MA-FORM-H |
| 28 | MA-FORM-H, MA-FORM-I |
| 29 | MA-FORM-J, MA-FORM-K |
| 30 | MA-FORM-L, MA-FORM-NDA |
| 31 | MA-APX-00, MA-CRF-A, MA-CRF-01, MA-CRF-02, MA-CRF-03, MA-CRF-04, MA-CRF-05, MA-CRF-06, MA-CRF-07, MA-CRF-08 |
| 32 | MA-CRF-09, MA-CRF-10, MA-AIM-B, MA-AIM-01, MA-AIM-02, MA-AIM-03, MA-AIM-04, MA-AIM-05, MA-AIM-06, MA-AIM-07, MA-AIM-08 |
| 33 | MA-AIM-09, MA-AIM-10, MA-SI-C, MA-SI-01, MA-SI-02, MA-SI-03, MA-SI-04, MA-SI-05, MA-SI-06, MA-SI-07, MA-SSET-00 |
| 34 | MA-SSET-00, MA-SSET-01, MA-SSET-02, MA-SSET-03, MA-SSET-04, MA-SSET-05, MA-SSET-05.1, MA-SSET-06, MA-SSET-07, MA-SSET-08, MA-SSET-09, MA-SSET-10 |
| 35 | MA-SSET-10, MA-SSET-11, MA-SSET-12, MA-SSET-13, MA-SSET-14, MA-SSET-15 |

## Administrative (32)

| ID | EoI ID | Page | § | Requirement | Mandatory |
|---|---|---|---|---|---|
| MA-ADM-01 |  | 1 | Cover letter | EoI invited from Indian Industries/Vendors, individually or in consortium, for End-to-End Realization followed by mission operations over two (02) years. |  |
| MA-ADM-03 |  | 1 | Cover letter | EoI documents can be downloaded from the issuing agency's website. |  |
| MA-ADM-06 |  | 2 | Cover letter | The agency reserves the right to cancel/re-issue the EoI process or to seek further information. |  |
| MA-ADM-07 |  | 2 | Cover letter | Companies found in corrupt or fraudulent practices will be debarred and their EoI not considered. |  |
| MA-ADM-I01 |  | 2 | Information item 1 | Registered address of the companies with phone, fax, e-mail, web. |  |
| MA-ADM-I02 |  | 3 | Information item 2 | Company status (Proprietary/Partnership/Private/Public Ltd.) with names and addresses of proprietor, partners, board of directors. |  |
| MA-ADM-I03 |  | 3 | Information item 3 | Associates: (a) Indian (b) Foreign. |  |
| MA-ADM-I04 |  | 3 | Information item 4 | List of major customers during the last 2 years with full address and contact persons. |  |
| MA-ADM-I05 |  | 3 | Information item 5 | Details of analog infrastructure/facilities owned/available/under construction. |  |
| MA-ADM-I06 |  | 3 | Information item 6 | Names and addresses of major shareholders and percentage of share capital. |  |
| MA-ADM-I07 |  | 3 | Information item 7 | Capital and turnover for the preceding 2 financial years with the latest annual report. |  |
| MA-ADM-I08 |  | 3 | Information item 8 | Financial capacity / credit facilities available. |  |
| MA-ADM-I09 |  | 3 | Information item 9 | Name and address of bankers. |  |
| MA-ADM-I10 |  | 3 | Information item 10 | Trade association to which the industry belongs. |  |
| MA-ADM-I11 |  | 3 | Information item 11 | Establishment/Sales/Service tax registration number. |  |
| MA-ADM-I12 |  | 3 | Information item 12 | Nature of business. |  |
| MA-ADM-I13 |  | 3 | Information item 13 | Solvency/financial capacity certificate issued by the firm's bankers. |  |
| MA-ADM-I14 |  | 3 | Information item 14 | Any other information the industry considers relevant. |  |
| MA-ADM-I15 |  | 3 | Information item 15 | Company profile clearly bringing out the areas of strength and weakness. |  |
| MA-ADM-I16 |  | 4 | Information item 16 | Self-assessment of technical and organisational competence to take part in the EoI. |  |
| MA-ADM-I17 |  | 4 | Information item 17 | Response forms as mentioned in the EoI. |  |
| MA-ADM-C-a |  | 4 | Completion (a) | Study all instructions, terms and conditions, forms and requirements; submission is deemed made with full understanding. |  |
| MA-ADM-C-b |  | 4 | Completion (b) | The response must be full and complete; failure to furnish required information may result in rejection. |  |
| MA-ADM-C-c |  | 4 | Completion (c) | All pages of the EoI submitted must be numbered and signed by the authorised signatory. |  |
| MA-ADM-C-d |  | 4 | Completion (d) | Canvassing is strictly prohibited; canvassed EoIs are liable to be rejected. |  |
| MA-ADM-C-e |  | 4 | Completion (e) | A Pre-EoI meeting will be arranged by the agency to explain the scope of work and clarify queries. |  |
| MA-ADM-C-f |  | 4, 5 | Completion (f) | Representatives' details to the Focal Point in advance for security clearance; an "Authorization Letter" is required; maximum two (2) representatives per bidder. |  |
| MA-ADM-C-g |  | 5 | Completion (g) | Pre-EoI queries must reach the agency at least five (5) days before the Pre-EoI meeting; requests to advance or postpone the meeting will not be entertained. |  |
| MA-ADM-C-h |  | 5 | Completion (h) | The EoI with all information shall reach the address, quoting the reference number, on or before the due date and time. |  |
| MA-ADM-C-i |  | 5 | Completion (i) | Hard-copy submission to the postal address; bulky responses in person to the agency's authorised representative; EoI number and due date on the cover; wrong tender box may be rejected; no acknowledgement for post/courier; e-mail or fax not accepted; late responses not considered. |  |
| MA-ADM-08 |  | 6 | Submission | Send the EoI to the Purchase and Stores Officer of the issuing agency, Bengaluru (full postal address in the EoI, page 6). The agency may accept or reject any or all responses without assigning reasons. |  |
| MA-FORM-NDA |  | 30 | 11 | Organisation shall sign a Non-Disclosure Agreement with the agency before the Pre-EoI meeting and if the purchase order is awarded. |  |

## Schedule (5)

| ID | EoI ID | Page | § | Requirement | Mandatory |
|---|---|---|---|---|---|
| MA-DATE-01 |  | 6 | Table 1 | Pre-EoI meeting (hybrid): 11 December 2026. |  |
| MA-DATE-02 |  | 6 | Table 1 | Last date of submission for clarification: 15 December 2026. |  |
| MA-DATE-03 |  | 6 | Table 1 | Pre-EoI presentation by vendor: 18 December 2026. |  |
| MA-DATE-04 |  | 6 | Table 1 | Last date for submission of EoI: 30 December 2026. |  |
| MA-DATE-05 |  | 6 | Table 1 | Opening date of EoI: 30 December 2026. |  |

## Procurement process (5)

| ID | EoI ID | Page | § | Requirement | Mandatory |
|---|---|---|---|---|---|
| MA-OBJ-2c |  | 10 | 2 | Detailed scope, technical requirements and contractual terms will be specified in the Request for Proposal (RFP) to be issued subsequently. |  |
| MA-PROC-01 |  | 11 | 3 | Procedure: Call for EoI → Pre-EoI Conference → EoI Response → Evaluation & shortlisting → RFP release → RFP response → Technical bid opening & evaluation → Price bid opening & evaluation → Purchase Order. |  |
| MA-PROC-02 |  | 11 | 3 Note 1 | A consortium shall be headed by a single agency, the focal point to the agency. |  |
| MA-PROC-03 |  | 11 | 3 Note 2 | Authorised agency team members will visit vendor facilities to ascertain infrastructure availability. |  |
| MA-EP-h |  | 22 | 10 | An RFP will be issued to shortlisted respondents for a detailed technical proposal and price (two-part bid). |  |

## Objective (5)

| ID | EoI ID | Page | § | Requirement | Mandatory |
|---|---|---|---|---|---|
| MA-INT-00 |  | 1 | Cover letter | The agency proposes to establish Mission ANTARIKSH, an Earth-based Human Spaceflight Engineering Simulation Facility for crew training, mission rehearsal, systems validation and evaluation of crew–system interactions. |  |
| MA-SRC-01 |  | 7 | Title page | Mission ANTARIKSH: Advanced Native Testbed for Analog Research in Indian Kinetography & Station Hardware. Government of India, Bengaluru. |  |
| MA-SRC-02 |  | 8 | Table of contents | Eleven sections: Introduction; Objective; Procedure for Finalizing Contract; Scope of Work; Transfer of Technology; Quantum of Work; Resources; Responsibility; Technical Evaluation Matrix; Eligibility and Evaluation Criteria; Response Forms. |  |
| MA-INT-1.1 |  | 9 | 1.1 | The agency proposes to increase industry participation in ground-based facilities for human spaceflight engineering, crew training and mission simulation through End-to-End Realization of Mission ANTARIKSH. |  |
| MA-OBJ-2a |  | 9, 10 | 2 | Identify Indian vendors/consortia with the technical capability, experience, infrastructure, manpower and financial capacity for the End-to-End Realization. |  |

## Scope of work (9)

| ID | EoI ID | Page | § | Requirement | Mandatory |
|---|---|---|---|---|---|
| MA-ADM-02 |  | 1, 2 | Cover letter | Mission ANTARIKSH comprises representative spacecraft and space station simulator modules, a Mission Control Centre and associated support infrastructure to simulate selected human spaceflight activities under controlled terrestrial conditions. |  |
| MA-ADM-04 |  | 2 | Cover letter | Scope: design, development, procurement, fabrication, assembly, deployment, integration, testing and commissioning of the facility and its systems, followed by operation, maintenance and management of the specified mission campaigns. |  |
| MA-INT-1.2 |  | 9 | 1.2 | Realization includes design through commissioning of the simulation facility, analog modules, hardware, software and support infrastructure; conduct of campaigns; operation and maintenance; inter-mission servicing and modifications; handover of identified systems. The facility shall meet the technical, functional, operational and safety requirements specified by the agency. |  |
| MA-INT-1.6a |  | 9 | 1.6 | The facility comprises representative Gaganyaan and Bharatiya Antariksh Station simulator modules, a Mission Control Centre, a Neutral Buoyancy Simulator, specialised SsET systems, and crew, medical, ground support and utility infrastructure. |  |
| MA-INT-1.6b |  | 9 | 1.6 | Simulated activities: operations within the modules, extravehicular activities, docking, robotic operations, crew coordination and contingency response. |  |
| MA-INT-1.6c |  | 9 | 1.6 | Hardware and software integrated to support Human-in-the-Loop (HITL) and Hardware-in-the-Loop (HIL) simulations under controlled terrestrial conditions. |  |
| MA-INT-1.6d |  | 9 | 1.6 | The facility shall provide for repeated mission campaigns, maintenance, reconfiguration and incorporation of modifications specified by the agency. |  |
| MA-OBJ-2b |  | 10 | 2 | Activities: design, development, fabrication, assembly, integration, testing, commissioning, operation and maintenance of the facility and systems, including support for analog mission campaigns. |  |
| MA-SOW-00 |  | 12 | 4 | The vendor is responsible for End-to-End Realization (design through commissioning) of the analog simulation facility, modules, hardware, software and support infrastructure, plus operation and maintenance, technical support for campaigns, and documentation and reports. Detailed requirements in the RFP. |  |

## Contract & quantum (4)

| ID | EoI ID | Page | § | Requirement | Mandatory |
|---|---|---|---|---|---|
| MA-OBJ-2d |  | 10 | 2 | Total contract period three (03) years: one (01) year facility realization and commissioning, then two (02) years mission operations and inter-mission maintenance; operations extendable by up to three (03) additional years. |  |
| MA-QOW-01 |  | 13 | 6 | Establish one (01) integrated Mission ANTARIKSH simulation facility. |  |
| MA-QOW-02 |  | 13 | 6 | Support six (06) analog mission campaigns in two (02) operational phases, three (03) per phase, preceded by a preparatory dry rehearsal. |  |
| MA-QOW-03 |  | 13 | 6 | Contract three (03) years: one (01) year realization and commissioning, two (02) years operations and inter-mission maintenance; extendable by up to three (03) years; handover of identified systems is part of contract completion. |  |

## Vendor responsibility (28)

| ID | EoI ID | Page | § | Requirement | Mandatory |
|---|---|---|---|---|---|
| MA-SOW-V1 |  | 12 | 4 Vendor 1 | Design and development of the simulation facility and associated systems. |  |
| MA-SOW-V2 |  | 12 | 4 Vendor 2 | Procurement, receipt inspection and inventory control of equipment, materials and consumables. |  |
| MA-SOW-V3 |  | 12 | 4 Vendor 3 | Fabrication, assembly and integration of simulator modules, hardware and software. |  |
| MA-SOW-V4 |  | 12 | 4 Vendor 4 | Installation of facility systems, mission control equipment and supporting services. |  |
| MA-SOW-V5 |  | 12 | 4 Vendor 5 | Subsystem testing, integrated testing, commissioning and submission of test reports. |  |
| MA-SOW-V6 |  | 12 | 4 Vendor 6 | Deployment of technical manpower and execution of mission operations support. |  |
| MA-SOW-V7 |  | 12 | 4 Vendor 7 | Operation, maintenance, approved modifications, documentation and handover of identified Mission ANTARIKSH systems. |  |
| MA-SOW-V8 |  | 12, 13 | 4 Vendor 8 | Storage, packaging and delivery of identified systems, sub-systems, hardware and software to the agency after completion of the full contract period. |  |
| MA-V8A-a | 8a(a) | 14 | 8a(a) | Establish the facility at the site identified/approved by the agency: simulator modules, Mission Control Centre and support infrastructure for HITL and HIL analog simulations. |  |
| MA-V8A-b | 8a(b) | 14 | 8a(b) | Design, development, construction, procurement, fabrication, assembly, installation, integration, testing and commissioning per agency specifications; sub-contractors allowed; the vendor retains full responsibility. |  |
| MA-V8A-c | 8a(c) | 14 | 8a(c) | Civil, electrical, HVAC, plumbing, fire safety (as per Indian norms) and other utility infrastructure. |  |
| MA-V8A-d | 8a(d) | 14 | 8a(d) | Procure capital/minor equipment, tools, jigs and fixtures for realization, testing and operation. |  |
| MA-V8A-e | 8a(e) | 14 | 8a(e) | Develop, integrate and maintain in-house critical subsystems — IoT frameworks, sensor arrays, telemetry modules and mission control software. |  |
| MA-V8A-f | 8a(f) | 14 | 8a(f) | Calibration and maintenance/servicing of capital equipment, sensors and instrumentation. |  |
| MA-V8A-g | 8a(g) | 14 | 8a(g) | Subsystem testing, integrated testing, Factory Acceptance Tests and Site Acceptance Tests per agency-approved procedures, following all QA guidelines. |  |
| MA-V8A-h | 8a(h) | 14 | 8a(h) | Support the campaigns: technical and ground-crew manpower, mission control operations, crew support, data recording and post-mission reporting. |  |
| MA-V8A-i | 8a(i) | 14 | 8a(i) | Inter-mission maintenance, servicing, reconfiguration and incorporation of agency-approved modifications. |  |
| MA-V8A-j | 8a(j) | 14 | 8a(j) | Prepare, maintain and supply documentation meeting quality standards: design documents, test reports, mission logs, O&M manuals. |  |
| MA-V8A-k | 8a(k) | 14 | 8a(k) | Quality management system limited to the facility build-up, with online quality control and monitoring, online assessment during realisation, and non-conformance reporting and management. |  |
| MA-V8A-l | 8a(l) | 15 | 8a(l) | Employ sufficient skilled manpower; replacements trained by the vendor, with agency certification if needed. |  |
| MA-V8A-m | 8a(m) | 15 | 8a(m) | Safety practices for crew/personnel, facility and hardware, including emergency egress and medical contingency support, through design, development, deployment and conduct phases. |  |
| MA-V8A-n | 8a(n) | 15 | 8a(n) | Maintain an asset register for all equipment procured, as specified by the agency. |  |
| MA-V8A-o | 8a(o) | 15 | 8a(o) | Maintain a register with calibration details for all equipment. |  |
| MA-V8A-p | 8a(p) | 15 | 8a(p) | QC audits of all design deliverables and documentation; records of findings and corrective-action closure. |  |
| MA-V8A-q | 8a(q) | 15 | 8a(q) | Confidentiality and controlled handling of all mission data, telemetry, crew data and documents provided by or generated for the agency. |  |
| MA-V8A-r | 8a(r) | 15 | 8a(r) | Handle, pack, transport and deliver identified deliverables, and hand over identified systems at contract completion. |  |
| MA-V8A-s | 8a(s) | 15 | 8a(s) | Complete each work order for the specified scope within the indicated timeframe. |  |
| MA-V8A-t | 8a(t) | 15 | 8a(t) | Perform all work strictly in accordance with the acceptance specifications of the agency. |  |

## Issuing-agency responsibility (18)

| ID | EoI ID | Page | § | Requirement | Mandatory |
|---|---|---|---|---|---|
| MA-SOW-H1 |  | 12 | 4 Agency 1 | Supply of mission requirements and functional and operational specifications. |  |
| MA-SOW-H2 |  | 12 | 4 Agency 2 | Supply of agreed reference drawings, interface data and mission procedures. |  |
| MA-SOW-H3 |  | 12 | 4 Agency 3 | Review and approval of designs, drawings and integration plans. |  |
| MA-SOW-H4 |  | 12 | 4 Agency 4 | Definition of mission profiles, campaign schedules and simulation scenarios. |  |
| MA-SOW-H5 |  | 12 | 4 Agency 5 | Review of testing procedures, test results and acceptance (FATs & SATs). |  |
| MA-SOW-H6 |  | 12 | 4 Agency 6 | Technical direction and coordination of agency mission activities. |  |
| MA-SOW-H7 |  | 12 | 4 Agency 7 | Approval of modifications and acceptance of identified deliverables. |  |
| MA-H8B-a | 8b(a) | 15 | 8b(a) | The agency's steering and monitoring committee monitors facility build-up and campaign conduct. |  |
| MA-H8B-b | 8b(b) | 15 | 8b(b) | Provide mission objectives, functional and operational requirements, reference configurations, interface data and mission procedures. |  |
| MA-H8B-c | 8b(c) | 15 | 8b(c) | Review and approve designs, drawings, integration plans and test procedures. |  |
| MA-H8B-d | 8b(d) | 15 | 8b(d) | Define mission profiles, campaign schedules, crew requirements and simulation scenarios. |  |
| MA-H8B-e | 8b(e) | 15 | 8b(e) | Inspect and certify the facility; witness and accept the FAT/SAT. |  |
| MA-H8B-f | 8b(f) | 15 | 8b(f) | Provide technical direction and coordination of agency mission activities. |  |
| MA-H8B-g | 8b(g) | 15 | 8b(g) | Review mission data, test results and reports submitted by the vendor. |  |
| MA-H8B-h | 8b(h) | 15 | 8b(h) | Liaise with the vendor throughout the contract period. |  |
| MA-H8B-i | 8b(i) | 15 | 8b(i) | Approve modifications and accept the identified deliverables. |  |
| MA-H8B-j | 8b(j) | 15 | 8b(j) | Major changes to the agreed configuration before contract: financial implications reviewed and mutually agreed. |  |
| MA-H8B-k | 8b(k) | 16 | 8b(k) | Additional financial requirements during execution evaluated by agency committee; commitments subject to mutual agreement. |  |

## Resources (2)

| ID | EoI ID | Page | § | Requirement | Mandatory |
|---|---|---|---|---|---|
| MA-RES-01 |  | 13 | 7 | Deploy qualified, experienced and trained engineering, supervisory, technical and operational personnel for design through commissioning of analog modules, SsET systems and facilities. |  |
| MA-RES-02 |  | 13 | 7 | Provide personnel for mission control, crew and ground support, mission operations, safety, maintenance and documentation, commensurate with agency-approved scope and schedule. |  |

## Transfer of technology (2)

| ID | EoI ID | Page | § | Requirement | Mandatory |
|---|---|---|---|---|---|
| MA-TOT-01 |  | 13 | 5 | The agency may, where required, extend technical support and make identified know-how, reference configurations, interface information, simulation logic and operational procedures available to the selected vendor. |  |
| MA-TOT-02 |  | 13 | 5 | Any ToT is limited to systems/processes identified by the agency, under applicable government procedures; scope, documentation and training support in the RFP and agreements. |  |

## Technical evaluation (23)

| ID | EoI ID | Page | § | Requirement | Mandatory |
|---|---|---|---|---|---|
| MA-ADM-05 |  | 2 | Cover letter | The EoI will be evaluated on the bidder's experience, understanding of scope of work, facility infrastructure, proposed methodology and work plan, skilled manpower and financial strength. |  |
| MA-INT-1.3 |  | 9 | 1.3 | Technical proposals evaluated on experience, understanding of scope, methodology and work plan, facilities and infrastructure, skilled human resources and financial strength. |  |
| MA-INT-1.4 |  | 9 | 1.4 | Vendors must be capable of the complete scope and furnish capabilities and experience in design, development, fabrication, system integration, testing and operation of simulation facilities or comparable projects. |  |
| MA-INT-1.5 |  | 9 | 1.5 | Proposals evaluated against eligibility criteria, technical requirements and the compliance matrix; prescribed response forms and supporting documents required. |  |
| MA-EVAL-1 |  | 16, 17, 18 | 9.1 | Operational Track Record & Field Experience in Analog Missions — 50 marks (Forms A, B, C); minimum 25; mandatory ≥5 missions, one terrain, 30+ cumulative days. | Yes |
| MA-EVAL-1a |  | 16, 17 | 9.1(a) | Design and fabrication capability, expertise in analog operations — 15 marks by documented missions (>8: 15; 6–8: 12; 5: 9; <5: 6). |  |
| MA-EVAL-1b |  | 17 | 9.1(b) | Terrain versatility — extreme low-temperature cold desert (5) and/or hyper-arid high-saline desert (5). |  |
| MA-EVAL-1c |  | 17 | 9.1(c) | International exposure — 10 marks, verified international-scale missions within one year before the EoI issue date. |  |
| MA-EVAL-1d |  | 17 | 9.1(d) | Cumulative simulation experience — 15 marks (>60 days: 15; 46–60: 12; 30–45: 9; <30: 6). |  |
| MA-EVAL-2 |  | 18, 19 | 9.2 | Infrastructure Capabilities — 40 marks (Form D); minimum 20; 2(a) mandatory. | Yes |
| MA-EVAL-2a |  | 18 | 9.2(a) | Validated infrastructure — 20 marks: deployed, fully operational, independently validated/certified Space/Analog Habitat with HITL under the IGSA standard Adherence Matrix. | Yes |
| MA-EVAL-2b |  | 18 | 9.2(b) | Integrated fabrication facility — 5 marks, owned or accessible through a documented arrangement, available for agency verification. |  |
| MA-EVAL-2c |  | 19 | 9.2(c) | Self-reliance — 10 marks: proprietary in-house capability for IoT frameworks, specialised sensor arrays, telemetry modules and mission control software (2.5 each), with proof of IP and mission deployment. |  |
| MA-EVAL-2d |  | 19 | 9.2(d) | Documented analog capability — 5 marks: three analog infrastructures, two completed and deployed with human subjects (4), one under development (1); definition of Analog Infrastructure given. |  |
| MA-EVAL-3 |  | 20 | 9.3 | Financial Soundness & Leadership Credibility — 10 marks, mandatory and qualifying: a Promoter/Founding Board Member with verifiable turnover ≥ ₹50 crore from other business(es) (Forms H, I, J). | Yes |
| MA-EVAL-T |  | 20 | 9 Total | Total 100 marks; minimum 50 to qualify. Evaluated on the compliance matrix (Form L); a mere "YES" is not acceptable; incomplete details are non-compliance. |  |
| MA-EP-a |  | 21 | 10 Process (a) | The agency's technical evaluation committee evaluates the responses. |  |
| MA-EP-b |  | 21 | 10 Process (b) | The committee evaluates all supporting documents; missing evidence may lead to rejection. |  |
| MA-EP-c |  | 21 | 10 Process (c) | Each response validated against eligibility, technical evaluation forms and supporting documents. |  |
| MA-EP-d |  | 21 | 10 Process (d) | The committee's decision is final; no correspondence outside the evaluation process. |  |
| MA-EP-e |  | 22 | 10 Process (e) | An authorised agency team visits vendor facilities with prior notice; evaluation is based on the forms and that verification. |  |
| MA-EP-f |  | 22 | 10 Process (f) | The committee reserves the right to reject any or all proposals. |  |
| MA-EP-g |  | 22 | 10 Process (g) | Minimum technical score 50/100 plus all mandatory criteria; responses below 50 rejected. |  |

## Eligibility (6)

| ID | EoI ID | Page | § | Requirement | Mandatory |
|---|---|---|---|---|---|
| MA-ELIG-00 |  | 21 | 10 | Only EoI respondents may take part in the RFP; the compliance matrix with evidence is mandatory; a consortium must identify its lead, the only party for correspondence. |  |
| MA-ELIG-a |  | 21 | 10 Eligibility (a) | Vendor or lead vendor is a Private Limited Company under the Companies Act 1956/2013 (certificate of incorporation). | Yes |
| MA-ELIG-b |  | 21 | 10 Eligibility (b) | Not blacklisted by any Central/State Government institution (self-attested declaration). | Yes |
| MA-ELIG-c |  | 21 | 10 Eligibility (c) | Vendor/lead possesses a pre-built, fully operational, independently validated/certified Space/Analog Habitat facility with HITL under the IGSA standard Adherence Matrix. | Yes |
| MA-ELIG-d |  | 21 | 10 Eligibility (d) | Minimum five (05) documented analog missions or simulations totalling at least thirty (30) days of active simulation operations, with field deployments. | Yes |
| MA-ELIG-e |  | 21 | 10 Eligibility (e) | At least one Promoter/Founding Board Member with verifiable turnover of ₹50 crore or more from other business(es), with a CA certificate for FY 2024-25. | Yes |

## Response form (9)

| ID | EoI ID | Page | § | Requirement | Mandatory |
|---|---|---|---|---|---|
| MA-FORM-A |  | 22 | 11 Form A | General details of the industry: name, year of establishment, core capabilities (≤2 pages), head office, Bangalore address, addresses of analog habitat/fabrication/operational setups (audit address highlighted), website. |  |
| MA-FORM-B |  | 23, 24 | 11 Form B | Experience in space analog/aerospace/extreme-environment missions: one table per mission (agency, type, terrain, dates, crew, HITL, role, work order, status, subcontracting) and a Summary of Missions with cumulative simulation days. |  |
| MA-FORM-C |  | 25 | 11 Form C | International exposure within one year before the issue date: facility/entity, country, mission and dates, nature of collaboration, bidder's responsibility; agreements as annexure. |  |
| MA-FORM-D |  | 26, 27 | 11 Form D | Infrastructure capabilities: validated habitat (IGSA), fabrication facility, analog infrastructures 1–3 (3 under development); in-house IoT frameworks, sensor arrays, telemetry modules, mission control software with IP proof and missions deployed. |  |
| MA-FORM-H |  | 27, 28 | 11 Form H | Financial details FY 2024-25 and FY 2025-26 (revenue, EBTD, aerospace share, net worth, share capital, shareholding) and promoter capitalisation & credibility (DIN, other entity, CIN, turnover, CA certificate). |  |
| MA-FORM-I |  | 28 | 11 Form I | Shareholding pattern by category of shareholder (total 100%). |  |
| MA-FORM-J |  | 29 | 11 Form J | Mandatory supporting documents I–VII: audited statements, unaudited 2025-26 if needed, revenue break-up certificate, promoter turnover CA certificate, proof of director role, proof of promoter role, habitat validation report with IGSA matrix. |  |
| MA-FORM-K |  | 29 | 11 Form K | Consortium (Yes/No): up to four partners with name, address, space work, agreement date, technology, infrastructure, manpower and financial support; agreement copy. |  |
| MA-FORM-L |  | 30 | 11 Form L | Acceptance of compliance matrix for sections 1–10 and "EoI Response Forms duly filled" (Yes/No, remarks). |  |

## Engineering (Appendix) (48)

| ID | EoI ID | Page | § | Requirement | Mandatory |
|---|---|---|---|---|---|
| MA-APX-00 |  | 31 | Appendix preamble | The vendor shall design, develop, construct, procure, install, integrate, test and commission the terrestrial simulation facilities and systems listed, and provide O&M and technical support for campaigns. Detailed configurations, quantities, performance criteria and acceptance requirements will be defined by the agency in the RFP and approved design documents. |  |
| MA-CRF-A |  | 31 | Appendix A | The Closed Roof Facility shall accommodate all analog infrastructure modules, supporting infrastructure and associated engineering systems within a common integrated facility. |  |
| MA-CRF-01 | CRF-01 | 31 | Appendix A | Facility Type: rectangular existing/leased/rented/owned industrial warehouse or hangar structure with heavy-duty concrete floor. |  |
| MA-CRF-02 | CRF-02 | 31 | Appendix A | Built-Up Area: minimum 3,600 m² internal clear all four sides area. |  |
| MA-CRF-03 | CRF-03 | 31 | Appendix A | Clear Height: minimum 15 m from finished floor to the underside of ventilation systems such as fans/exhaust fans placed beneath the primary structural trusses. |  |
| MA-CRF-04 | CRF-04 | 31 | Appendix A | Analog Infrastructure clearance area inside the CRF: minimum 850 m² (refer the drawing for layout). |  |
| MA-CRF-05 | CRF-05 | 31 | Appendix A | Doors Entry/Exit (to be discussed): a total of 1. 03 Main Heavy Vehicle entry/exits and 2. main exits with motorized rolling shutter, minimum 6 m × 6 m. |  |
| MA-CRF-06 | CRF-06 | 31 | Appendix A | Windows: glass windows, if present, shall be covered entirely, as complete blackout conditions are required for mission simulations. |  |
| MA-CRF-07 | CRF-07 | 31 | Appendix A | Internal Logistics: minimum 4 m clear peripheral heavy-vehicle and maintenance corridor. |  |
| MA-CRF-08 | CRF-08 | 31 | Appendix A | Parking: parking for 10 cars and 20 two-wheelers, within site or within 200 m walking distance. |  |
| MA-CRF-09 | CRF-09 | 32 | Appendix A | Material Handling: provision for forklift movement, heavy lifting, equipment staging and crane interfaces. |  |
| MA-CRF-10 | CRF-10 | 32 | Appendix A | Reconfiguration: modular and reversible construction enabling future changes and relocation. |  |
| MA-AIM-B |  | 32 | Appendix B | The facility shall accommodate the analog infrastructure modules and their structural support systems, including internal scenarios comprising the hardware elements and internal architecture of Gaganyaan and BAS. |  |
| MA-AIM-01 | AIM-01 | 32 | Appendix B | Gaganyaan Crew Module (CM): 1:1-scale ground simulation module (3 m Ø × 3 m height) with compatible crew ingress ladder. |  |
| MA-AIM-02 | AIM-02 | 32 | Appendix B | Gaganyaan Service Module (SM): scaled-down, visually representative mock-up (2.75 m Ø × 1.8 m height) integrated with the CM simulation setup. |  |
| MA-AIM-03 | AIM-03 | 32 | Appendix B | BAS Airlock Module (BAM): 1:1-scale terrestrial simulation module (4 m × 4 m × 4 m). |  |
| MA-AIM-04 | AIM-04 | 32 | Appendix B | BAS Lab Module (BLM): 1:1-scale laboratory module with adapter extension (4 m Ø × 8.6 m length). |  |
| MA-AIM-05 | AIM-05 | 32 | Appendix B | BAS Utility Module (BUM): 1:1-scale laboratory module with adapter extension (4 m Ø × 8 m length). |  |
| MA-AIM-06 | AIM-06 | 32 | Appendix B | BAS Crew Support Module (BCM): cuboidal crew module (12.2 m × 2.45 m × 2.9 m) accommodating four astronauts. |  |
| MA-AIM-07 | AIM-07 | 32 | Appendix B | BAS Node / Connector Module (BNM): a node (2.5 m Ø × 3.4 m length) connecting BAS Lab Module, BAS Crew Support Module and BAS Utility Module. |  |
| MA-AIM-08 | AIM-08 | 32 | Appendix B | Neutral Buoyancy Simulator (NBL/NBS): temporary/semi-permanent aquatic simulator (10 m × 10 m × 5 m depth) with submerged static BAS module mock-up; dedicated water supply, filtration, circulation and drainage. |  |
| MA-AIM-09 | AIM-09 | 33 | Appendix B | BAS static module for NBL operations (BNM): 3:4-scale static BAS module limited to external structure only. |  |
| MA-AIM-10 | AIM-10 | 33 | Appendix B | Supporting Structural Truss System (SSTS): a mild-steel supporting structural frame to support the BAS modules. |  |
| MA-SI-C |  | 33 | Appendix C | The Closed Roof Facility shall provide support facilities for crew accommodation, mission operations, medical support and facility maintenance. |  |
| MA-SI-01 | SI-01 | 33 | Appendix C | Mission Control Centre (MCC): 45 m²; mission monitoring, operator stations, communication and telemetry infrastructure (7 m × 6.5 m). |  |
| MA-SI-02 | SI-02 | 33 | Appendix C | Astronaut Isolation / Crew Quarters: 50 m²; accommodation for 04 crew (7 m × 7.2 m) with sleeping pods, toilets, showers, galley, lounge and tabletop trainer. |  |
| MA-SI-03 | SI-03 | 33 | Appendix C | Ground Crew Accommodation: 100 m²; accommodation for 10 personnel (10 m × 10 m) with sleeping areas, lockers and segregated sanitation facilities. |  |
| MA-SI-04 | SI-04 | 33 | Appendix C | Medical Room: 50 m²; medical assessment, emergency stabilisation and treatment facilities (7 m × 7.2 m). |  |
| MA-SI-05 | SI-05 | 33 | Appendix C | Visitor & Media Area: as required; controlled visitor reception and observation facilities. |  |
| MA-SI-06 | SI-06 | 33 | Appendix C | Mechanical / Machine Room: 100 m²; generator, mechanical services, maintenance and equipment storage (10 m × 10 m). |  |
| MA-SI-07 | SI-07 | 33 | Appendix C | Pump Room: 50 m²; general water supply, NBL water services and related pumping equipment (5 m × 10 m). |  |
| MA-SSET-00 |  | 33, 34 | SsET | Provide fifteen (15) principal SsET systems with the mounting, power, controls, communications, safety provisions and facility/module interfaces required for integrated mission operations. |  |
| MA-SSET-01 | SsET 01 | 34 | SsET 01 | IVA and EVA Simulation Suits: reproduce selected fit, mobility, ergonomic and operational characteristics of IVA and EVA suits, with cooling, communications, monitoring and suspension interfaces. |  |
| MA-SSET-02 | SsET 02 | 34 | SsET 02 | Upper Torso Compression System: controlled upper-torso compression hardware for launch, ascent, abort and re-entry loading cues, integrated with the crew seat and coordinated simulation controls. |  |
| MA-SSET-03 | SsET 03 | 34 | SsET 03 | Vibro-Acoustic Simulation System: crew-seat motion/vibration and acoustic cues for launch, ascent, abort, re-entry, descent and splashdown, synchronised with the mission sequence. |  |
| MA-SSET-04 | SsET 04 | 34 | SsET 04 | Docking Simulation Kit: joysticks, crew-console interfaces and computing/control hardware for rendezvous, proximity operations, docking and berthing, with real-time visual feedback and interfaces to the Mechanical Docking Platform. |  |
| MA-SSET-05 | SsET 05 | 34 | SsET 05 | Docking Adaptors and Hatches: operable docking adaptors and hatch assemblies for crew transfer, opening/closing, latching/unlatching and simulated capture at the designated module interfaces. |  |
| MA-SSET-05.1 | SsET 05.1 | 34 | SsET 05.1 | Mechanical Docking Platform: controlled-motion platform and payload-module interface for approach, alignment, contact, capture and undocking, integrated with SsET 04 and SsET 05. |  |
| MA-SSET-06 | SsET 06 | 34 | SsET 06 | Internal Gravity Offload System: body-weight offloading and movement-tracking hardware for microgravity translation, equipment handling and hatch operations within the BAS habitation/laboratory module, with harnesses and emergency recovery. |  |
| MA-SSET-07 | SsET 07 | 34 | SsET 07 | Bharat Arm: manually controlled and automated robotic-arm configurations for payload positioning, alignment and berthing, with end-effectors, operator controls and protective interlocks. |  |
| MA-SSET-08 | SsET 08 | 34 | SsET 08 | Non Precision Planar Air Bearing Floor and Miniature Robotic Arm: air-bearing table and miniature arm for low-friction planar movement of spacecraft/module models; proximity, docking, berthing and control-algorithm evaluation. |  |
| MA-SSET-09 | SsET 09 | 34 | SsET 09 | Space Motion Sickness Induction Chair: controlled yaw-rotation chair for vestibular adaptation and sensorimotor studies, with occupant restraints, monitoring interfaces, operator supervision and emergency stop. |  |
| MA-SSET-10 | SsET 10 | 34, 35 | SsET 10 | Extra Vehicular Activity Mobility Simulation Systems: Skylift and suspended EVA configurations for maintenance familiarisation, external task positioning and gravity-offloaded translation, with suit interfaces, restraints and recovery. |  |
| MA-SSET-11 | SsET 11 | 35 | SsET 11 | Deployable Solar Array: electromechanical deployment/stowage demonstrators for the Gaganyaan service module and representative static BAS solar-array assemblies for EVA familiarisation, inspection and maintenance rehearsal. |  |
| MA-SSET-12 | SsET 12 | 35 | SsET 12 | Camera System: fixed and portable cameras for crew/activity observation, operations monitoring, inspection and recording, integrated with module locations and the Mission Control Centre. |  |
| MA-SSET-13 | SsET 13 | 35 | SsET 13 | Orbital Projection Screen: integrated visual display of synchronised orbital Earth views, space backgrounds and day/night transitions for module viewports and EVA simulation activities. |  |
| MA-SSET-14 | SsET 14 | 35 | SsET 14 | Health and Fitness System: agreed exercise, physiological countermeasure and crew-monitoring hardware for analog human-performance studies; final selection, scope and protocols confirmed by the agency in the RFP. |  |
| MA-SSET-15 | SsET 15 | 35 | SsET 15 | Virtual Reality Systems: VR equipment and simulation interfaces for the agency-specified training scenarios; final scenarios, hardware and integration scope confirmed in the RFP. |  |
