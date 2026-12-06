# Grand Metropolitan Hotel

## Escalation & Service Level Agreement (SLA) Policy

**Document ID:** GMH-SLA-POL-001\
**Version:** 1.0\
**Status:** Demonstration Policy\
**Property:** Grand Metropolitan Hotel\
**Purpose:** Define response priorities, SLA windows, escalation
triggers, and management intervention rules for grievances.

> **Important:** This is a fictional policy created for the ResolveAI
> demonstration project. It does not represent the internal policy of
> any real hotel.

------------------------------------------------------------------------

## 1. Priority Levels

ResolveAI and hotel staff use four standard priority levels.

### Urgent

**SLA: 12 hours**

Use for: - Immediate safety risks - Exposed electrical wiring - Active
major hazards - Serious emergency conditions - Critical facility
failures with significant safety implications

Urgent cases should receive immediate operational attention even though
the formal resolution window is 12 hours.

------------------------------------------------------------------------

### High

**SLA: 24 hours**

Use for: - Significant room failures - Major HVAC failures affecting
guest comfort - Extended service disruption - Multiple-guest operational
issues - Significant unresolved complaints

------------------------------------------------------------------------

### Medium

**SLA: 48 hours**

Use for: - Standard maintenance problems - Billing disputes - Moderate
housekeeping issues - Routine technology problems - Normal service
complaints

------------------------------------------------------------------------

### Low

**SLA: 72 hours**

Use for: - Minor defects - Cosmetic concerns - Non-urgent requests -
Preferences and informational requests

------------------------------------------------------------------------

## 2. SLA Calculation

The SLA clock begins when the grievance is successfully created.

For a grievance created at time `T`:

-   Urgent deadline = `T + 12 hours`
-   High deadline = `T + 24 hours`
-   Medium deadline = `T + 48 hours`
-   Low deadline = `T + 72 hours`

The application should calculate remaining time dynamically rather than
storing hardcoded countdown text.

------------------------------------------------------------------------

## 3. SLA Status

A grievance may display: - Time Remaining - Due Soon - SLA Breached -
Resolved Within SLA

A resolved grievance should be evaluated using its actual resolution
timestamp.

------------------------------------------------------------------------

## 4. Due-Soon Threshold

A grievance should be considered **Due Soon** when less than 25% of its
assigned SLA window remains.

Examples: - Urgent: less than 3 hours remain - High: less than 6 hours
remain - Medium: less than 12 hours remain - Low: less than 18 hours
remain

------------------------------------------------------------------------

## 5. SLA Breach

A grievance is breached when the current time passes its SLA deadline
while the grievance remains unresolved.

When a breach occurs: 1. Mark the case as SLA Breached. 2. Notify or
flag the responsible administrator. 3. Escalate to the appropriate
manager according to operational circumstances. 4. Record the escalation
in the audit history.

A breach must not be hidden merely because the case is subsequently
reassigned.

------------------------------------------------------------------------

## 6. Escalation Triggers

Escalate when: - A case becomes SLA-breached. - An Urgent case has not
been accepted promptly. - A safety-critical issue remains unresolved. -
Multiple guests report the same operational issue. - A complaint
repeatedly reopens. - A department cannot resolve the issue. - The guest
requests managerial intervention after normal handling. - A significant
issue affects multiple rooms or public areas.

------------------------------------------------------------------------

## 7. Repeated and Related Issues

If several grievances appear to describe the same underlying problem: 1.
Identify the common issue. 2. Link or group the cases where appropriate.
3. Notify the responsible department. 4. Consider escalation if the
issue is systemic. 5. Management should review whether a preventive
action is required.

This policy supports the use of semantic similarity/embeddings in
ResolveAI to identify potentially related complaints.

------------------------------------------------------------------------

## 8. Priority Override

AI-generated priority is a recommendation.

An authorized administrator may change priority after reviewing the
actual circumstances.

When priority changes: 1. Store the administrator's action in grievance
history. 2. Recalculate the SLA using the new authoritative priority. 3.
Preserve the original AI recommendation for auditability.

The final administrator-assigned priority is authoritative.

------------------------------------------------------------------------

## 9. Department Assignment

AI may recommend a department based on the complaint and available hotel
departments.

The administrator may override the recommendation.

The system should preserve: - AI-recommended department - Final assigned
department

This allows later analysis of AI routing accuracy.

------------------------------------------------------------------------

## 10. Escalation Levels

### Level 1 --- Department

Handled by the assigned operational department.

### Level 2 --- Supervisor

Used for overdue, repeated, or difficult cases.

### Level 3 --- Duty Manager

Used for significant guest dissatisfaction, safety issues,
multi-department issues, or serious SLA breaches.

### Level 4 --- Senior Management

Used for major incidents, systemic failures, serious reputational risk,
or circumstances requiring senior authorization.

------------------------------------------------------------------------

## 11. AI and Escalation Boundaries

AI may: - Recommend priority. - Identify likely SLA risk. - Retrieve
escalation rules. - Recommend department routing. - Detect
repeated/related complaints. - Draft an escalation summary.

AI must not: - Claim that a manager was notified unless the system
confirms it. - Claim a repair was performed. - Authorize compensation. -
Override an administrator's final decision. - Invent escalation
policies.

------------------------------------------------------------------------

## 12. Audit Requirements

Every meaningful escalation should record: - Case ID - Previous status -
New status - Previous priority - New priority - Trigger/reason - Actor -
Timestamp

This supports operational traceability and later evaluation of the AI
workflow.

------------------------------------------------------------------------

## 13. Example Decisions

### Example A --- Exposed Wiring

Complaint: "There's exposed electrical wiring near the swimming pool."

Recommended: - Priority: Urgent - Department: Engineering - Escalation:
Duty Manager - Relevant policy: Emergency & Safety SOP

Reason: The complaint describes an immediate physical safety hazard.

### Example B --- AC Failure

Complaint: "The AC in room 402 hasn't cooled the room since last night."

Recommended: - Priority: High or Urgent depending on circumstances -
Department: Engineering - Relevant policy: Maintenance & Engineering SOP

### Example C --- Duplicate Dinner Charge

Complaint: "I was charged twice for dinner."

Recommended: - Priority: Medium - Department: Billing/Front Desk where
available - Supporting department: Food & Beverage - Relevant policy:
Billing & Front Desk Policy

------------------------------------------------------------------------

## 14. Policy Precedence

When policies appear to overlap:

1.  Immediate safety requirements take precedence.
2.  Emergency/Safety SOP takes precedence over normal service procedures
    for safety incidents.
3.  Administrator decisions take precedence over AI recommendations.
4.  Specific departmental policy takes precedence over generic service
    guidance.
5.  If no applicable policy is found, the system must clearly indicate
    that no policy was retrieved rather than inventing one.
