# PROJECT: DigiCraftora.com — Complete Online Appointment Booking System

## 1. Project Overview

Build a complete, responsive, production-ready online appointment booking website for **DigiCraftora**, a digital services agency.

Business name: DigiCraftora  
Website domain: DigiCraftora.com  
Tagline: Design • Develop • Grow  
Phone/WhatsApp: +91 7427979100  
Email: webcraftbd777@gmail.com

The website must allow customers to book consultations online and allow the business owner to manage every appointment through a secure admin dashboard.

Do not build only a static landing page or visual prototype. Implement the real frontend, backend APIs, database, authentication, validation, booking conflict prevention, and admin management functionality.

## 2. Design and Branding

Create a premium, modern dark-themed interface.

- Main background: black and deep navy.
- Accent colors: cyan, electric blue, and purple gradients.
- Modern typography, subtle glow effects, smooth animations, and clean spacing.
- Responsive design for mobile, tablet, laptop, and desktop.
- Add the DigiCraftora logo from the supplied project assets if available.
- If no logo exists, create a simple text-based logo without inventing a registered brand symbol.
- Include clear loading, empty, success, and error states.
- Use accessible labels, keyboard navigation, readable contrast, and proper form validation.
- Do not copy another company's exact branding or layout.

The website should look professional and trustworthy, with a premium agency-style appearance.

## 3. Required Pages

Create these pages:

1. Home
2. Book an Appointment
3. Booking Confirmation
4. Manage or Request Changes to a Booking
5. Admin Login
6. Admin Dashboard
7. Privacy Policy
8. Terms and Conditions
9. Custom 404 Page

## 4. Home Page

Include:

- DigiCraftora logo and tagline.
- Hero section with a clear “Book an Appointment” button.
- Agency introduction.
- Services section.
- How the booking process works.
- Why choose DigiCraftora.
- Frequently Asked Questions.
- Contact information.
- WhatsApp contact button.
- Footer with navigation and legal links.

The main call-to-action must navigate to the actual booking form.

## 5. Customer Appointment Booking Form

Build a fully functional form containing:

### Customer details
- Full name — required.
- Email address — required and validated.
- WhatsApp or phone number — required and validated.

### Service selection

Provide these options:

- Website Design & Development
- E-commerce Website
- Salon Booking Website
- Logo & Graphic Design
- Digital Marketing
- SEO Services
- Domain & Hosting Setup
- Other Digital Services

### Appointment details
- Preferred appointment date.
- Available appointment time slots.
- Preferred meeting method:
  - WhatsApp
  - Phone Call
  - Google Meet
- Project description.
- Submit Appointment button.

Make the project description optional but limit its length.

Use a date picker that prevents customers from selecting dates in the past. Display only valid, configured available time slots.

Do not show unavailable or already-booked time slots as available.

## 6. Booking Backend and Business Rules

Implement real server-side booking functionality.

When a customer submits a booking:

1. Validate every required field on the server.
2. Verify that the selected service and meeting method are permitted.
3. Verify the appointment date and time against the configured business schedule.
4. Check whether the selected slot is still available.
5. Save the appointment to the database.
6. Generate a unique, non-guessable booking reference.
7. Return a confirmation only after the database transaction succeeds.

If any database operation fails, display a clear error message and do not claim the appointment was booked.

Prevent double bookings using database constraints and an atomic database operation or transaction. Two customers attempting to book the same slot simultaneously must not both succeed.

Use an appointment status system:

- Pending
- Approved
- Rejected
- Cancelled
- Reschedule Requested
- Completed

Define the exact rules for when a slot is considered occupied. Pending and approved bookings should reserve the slot until rejected, cancelled, or otherwise released according to the configured policy.

Use the correct business timezone. Store timestamps consistently and display appointment times in the configured timezone.

## 7. Booking Confirmation

After a successful database save, show a confirmation page containing:

- Unique booking reference.
- Customer name.
- Selected service.
- Appointment date and time.
- Preferred meeting method.
- Current status, initially Pending.
- Business contact information.
- A button to contact DigiCraftora on WhatsApp.

Provide a way to safely look up an appointment or request a cancellation/reschedule using a secure, time-limited token or verified customer contact.

Never expose another customer's booking details through a predictable booking ID.

## 8. Admin Dashboard

Create a secure, protected admin area.

### Dashboard overview
Display useful counts for pending, approved, cancelled, and completed appointments.

### Appointment management
The admin must be able to:

- View all appointments.
- Search by booking reference, customer name, email, or phone.
- Filter by date, service, and status.
- Open an appointment's full details.
- Approve or reject pending requests.
- Cancel an appointment.
- Reschedule an appointment.
- Mark appointments as completed.
- View project descriptions and meeting preferences.

Require a confirmation before destructive or status-changing actions.

When rescheduling, verify the new slot's availability on the server and prevent conflicts.

### Schedule management
Allow the admin to:

- Configure business operating days.
- Configure appointment start and end times.
- Set appointment duration and optional buffer time.
- Configure advance-booking limits.
- Block dates and individual time slots.
- Manage holidays and unavailable periods.

A blocked or fully booked slot must not be offered to customers.

### Admin authentication
Use secure Supabase Authentication or another trusted authentication system.

- No public admin registration.
- No hardcoded passwords.
- No admin secrets in frontend code.
- Protect admin pages and all admin API endpoints.
- Verify admin authorization on the server for every privileged action.
- Use secure session handling and logout functionality.
- Apply rate limits to login and sensitive endpoints.

## 9. Database and Security

Use Supabase PostgreSQL as the primary database.

Create migrations for tables such as:

### appointments
- id
- booking_reference
- customer_name
- customer_email
- customer_phone
- service
- appointment_date
- start_time
- end_time
- timezone
- meeting_method
- project_description
- status
- secure_management_token_hash, if used
- created_at
- updated_at

### admin_users
- user_id
- role
- created_at

### business_hours
- weekday
- opening_time
- closing_time
- is_open

### blocked_slots
- id
- start_at
- end_at
- reason
- created_at

Add any additional tables needed for slot reservations, audit logs, or rescheduling history.

### Security requirements

- Enable Row Level Security (RLS) on all tables exposed through Supabase APIs.
- Deny public access to private appointment records by default.
- Never allow anonymous users to list or read all bookings.
- Use a server-only Supabase service-role key only where necessary.
- Never expose the service-role key in browser code or NEXT_PUBLIC environment variables.
- Validate and sanitize input on the server.
- Use parameterized database operations.
- Avoid logging personal information or secret tokens.
- Add appropriate rate limiting and abuse prevention.
- Do not store unnecessary customer data.
- Do not store plaintext management tokens.

For booking conflicts, use a database-level constraint or a transaction-safe reservation function. Make sure the chosen design handles concurrent requests correctly.

## 10. API Endpoints

Implement secure endpoints equivalent to:

- GET /api/slots?date=YYYY-MM-DD
- POST /api/bookings
- GET /api/bookings/lookup
- POST /api/bookings/reschedule-request
- POST /api/bookings/cancel-request
- GET /api/admin/appointments
- PATCH /api/admin/appointments/:id
- GET /api/admin/schedule
- PATCH /api/admin/schedule
- POST /api/admin/blocked-slots
- DELETE /api/admin/blocked-slots/:id

These are required capabilities; adapt the exact endpoint structure to the selected framework.

Every endpoint must validate inputs and enforce authorization server-side.

Public booking endpoints must return only the minimum information necessary.

## 11. English, Hindi, and Bengali

Add a language selector with:

- English
- हिन्दी
- বাংলা

Translate navigation, form labels, validation messages, booking status labels, buttons, confirmation messages, and essential dashboard labels.

Use a proper internationalization library or a maintainable translation dictionary.

Persist the selected language using an appropriate user preference mechanism.

Do not translate customer-entered names, email addresses, phone numbers, or project descriptions automatically.

## 12. WhatsApp and Notifications

Add WhatsApp contact buttons using:

https://wa.me/917427979100

Use URL-encoded message text for prefilled messages.

Display the contact email as:

webcraftbd777@gmail.com

If email notifications are implemented, use a server-side email provider and environment variables.

Send notifications only after the relevant database operation succeeds.

Do not claim that an email or WhatsApp notification was sent unless the operation was actually completed successfully.

Do not assume that clicking a WhatsApp link automatically sends a message.

## 13. Recommended Technology Stack

Use:

- Next.js with TypeScript.
- React.
- Tailwind CSS.
- Supabase PostgreSQL.
- Supabase Authentication for administrators.
- Server-side API routes or server actions.
- A maintained validation library such as Zod.
- A suitable date/time library with timezone support.
- Automated tests for booking conflicts and authorization.

Use stable, compatible dependency versions.

If the builder uses another suitable stack, keep the same security, database, and functional requirements.

## 14. Testing Requirements

Create automated tests for:

- Successful booking.
- Missing required fields.
- Invalid email and phone number.
- Past dates.
- Invalid or unavailable time slots.
- Double booking attempts.
- Two concurrent attempts for the same slot.
- Database failures.
- Booking reference generation.
- Unauthorized admin access.
- Admin approval and rejection.
- Rescheduling to an occupied slot.
- Cancellation and slot release.
- RLS and customer data isolation.
- English, Hindi, and Bengali UI selection.

Run available linting, type checks, database migration checks, and tests.

Use a separate test database or isolated test fixtures. Do not create fake appointments in the live database.

If credentials or deployment access are unavailable, clearly identify the tests that could not be run. Never report unexecuted tests as passing.

## 15. Deployment Instructions

Provide:

- A complete README.md.
- Installation instructions.
- Local development commands.
- An .env.example file containing variable names only.
- Supabase project setup steps.
- Database migration instructions.
- Admin account setup instructions.
- Local testing instructions.
- Production build and deployment instructions.
- Custom domain and DNS configuration guidance for DigiCraftora.com.
- A production launch checklist.

Include the required environment variable names, such as:

NEXT_PUBLIC_SITE_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

Add email provider variables only if email notifications are implemented.

Never place real passwords, tokens, API keys, or secret values in the example file.

## 16. Implementation Workflow

Build the project in these phases:

Phase 1: Project setup, brand design, responsive layout, and translations.

Phase 2: Supabase schema, migrations, authentication, and security policies.

Phase 3: Booking form, real availability checks, atomic slot reservation, and confirmation.

Phase 4: Admin dashboard, appointment status management, schedule configuration, and blocked slots.

Phase 5: Cancellation/rescheduling requests, notifications if configured, and customer privacy controls.

Phase 6: Automated tests, security review, responsive testing, documentation, and deployment preparation.

At the end of each phase, report:

- Files created or modified.
- Features implemented.
- Database changes.
- Tests actually run and their results.
- Remaining issues and configuration requirements.

## Final Acceptance Criteria

The project is complete only when:

1. A customer can submit a real booking.
2. The booking is saved to the configured database.
3. A valid booking reference is returned only after a successful save.
4. Duplicate and concurrent bookings for the same slot are prevented.
5. An authenticated admin can manage appointments.
6. Public users cannot access private customer records.
7. Customers can safely request rescheduling or cancellation.
8. English, Hindi, and Bengali interfaces work.
9. The application builds and the implemented tests pass.
10. Deployment and environment setup instructions are documented.

Start by inspecting the existing project files if a project already exists. Reuse working code where appropriate, avoid duplicating existing features, and implement the system phase by phase. Do not stop after creating a static mockup. Clearly label anything that remains incomplete or unverified.