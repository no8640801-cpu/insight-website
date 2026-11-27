# TODO — Expert Accounts and Dashboard

## [x] Admin can create an expert account with sign-in credentials
- In the admin dashboard, provide a place where an administrator can create an account for each expert.
- The administrator enters the expert's email and password; the expert can sign in on the existing login page with that email and password.
- Only an authenticated administrator can create an expert account, and the password must not be stored in the expert profile or exposed to browser code.

## [x] Experts have their own dashboard with their meetings and review reports
- After sign-in, an expert lands on an expert-specific dashboard rather than the customer or admin dashboard.
- An expert sees meetings assigned to that expert.
- An expert sees and can open the analysis reports that clients selected for that expert to review; an expert must not see another expert's meetings/reports or unrelated customer reports.

## [x] Admin-created experts populate the client Analysis Experts directory
- Remove the fixed list of experts from the client-facing Analysis Experts tab; show experts created and managed by the admin instead.
- When the admin adds an expert account, that expert is also available in the client-facing Analysis Experts tab so clients can request consultation and book a meeting with that expert.
- Keep the existing client-side Pro eligibility and booking workflow intact, and do not delete historical meeting records when removing the hard-coded directory entries.

## [x] Startup Consultant dashboard and chat page display their styling
- The Startup Consultant section on the customer dashboard appears with its CSS styling rather than unstyled markup.
- Clicking “Let's Discuss” opens a consultant page with its styled introduction, chat panel, messages, and composer rather than unstyled markup.
- The promotion and chat page remain readable and usable on mobile-sized screens.
