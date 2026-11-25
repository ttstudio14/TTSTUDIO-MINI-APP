# TTSTUDIO MINI APP

TTSTUDIO Official Telegram Mini App

## 1. Project Overview

Build a complete Telegram Mini App for TTSTUDIO.

The system supports customers, companions and administrators.

The interface uses a cute cream pastel design with a clean,
friendly and professional layout.

## 2. Main Technology Architecture

- Frontend: React
- Backend: Cloudflare Workers
- Database: Supabase PostgreSQL
- Authentication: Telegram Web App identity verification
- Bot: Existing Telegram Bot @TTSTUDIOO_BOT
- Hosting: Free-tier services where technically suitable

Paid services must not be required for normal customer usage.

## 3. User Roles

### Customer
- Browse services
- View companion profiles
- Submit bookings
- Select a companion
- View order status
- Receive Telegram notifications

### Companion
- Manage companion profile
- Submit profile photos and videos
- Set availability
- Apply for available orders
- Accept or reject assigned orders
- View order status

### Administrator
- Manage bookings
- Manage companions
- Manage service categories and prices
- Manage order dispatch
- Manage testimonials
- Manage announcements and promotions
- Manage user permissions

## 4. Booking System

- Multiple services in one booking
- 30-minute, 1-hour and 2-hour durations
- Customer contact information
- Requested companion selection
- Companion gender preference
- Game name and game mode
- Virtual partner options
- Additional services
- Night order surcharge
- Booking notes
- Automatic order number

## 5. Order Dispatch System

Orders must not be assigned by first-come-first-served rules.

### Unspecified Companion

1. Administrator publishes the order.
2. Eligible companions apply.
3. System collects applicants.
4. Customer views the available candidates.
5. Customer selects a companion.
6. System confirms the assignment.
7. Only the selected companion receives the confirmed order.

### Specified Companion

1. Administrator assigns the requested companion.
2. Companion accepts or rejects the order.
3. Rejection must include a reason.
4. Administrator can reassign, cancel or reschedule.

The original order number must remain unchanged when an order is reassigned.

## 6. Services

### Chat
- Text
- Voice messages
- Voice calls
- Video calls

### Gaming
- PC games
- Mobile games
- Technical or entertainment sessions

### Virtual Partner
- Text
- Voice messages
- Voice calls
- Video calls
- Sleep assistance
- Watch together
- Avatar service
- Buyout options
- Different service periods

### Other Services
- Sleep assistance
- Wake-up service
- Watch together
- Listening and emotional support
- Avatar service

### Add-ons
- Sweet order
- Guaranteed win

Service restrictions must be enforced by the backend.

## 7. Order Rules

- Night order starts at 11:30 PM.
- Night surcharge: RM5.
- Night surcharge cannot be booked without a service.
- Service duration options: 30 minutes, 1 hour and 2 hours.
- Prices must be manageable by administrators.

## 8. Telegram Integration

- Verify Telegram Web App initData on the backend.
- Send booking notifications.
- Send companion application notifications.
- Send customer selection notifications.
- Send order status updates.
- Protect Telegram Bot Token on the server.

## 9. Security

- Enable Row Level Security.
- Verify user identity on the backend.
- Never expose service role keys in frontend code.
- Never expose Telegram Bot Token.
- Restrict administrator permissions.
- Validate booking prices and order operations on the server.

## 10. Development Rules

- Complete architecture before implementation.
- Keep frontend, backend and database responsibilities separate.
- Use complete and consistent files.
- Avoid unnecessary repeated changes.
- Test each module before integration.
- Preserve existing project decisions.
- Prefer free services.
- Do not deploy incomplete or insecure functionality.

## 11. Planned Project Structure

frontend/
  src/

worker/
  index.js

supabase/
  schema.sql
  seed.sql

README.md
