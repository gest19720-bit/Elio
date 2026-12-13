# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Small-business owners who need help keeping routine business work visible and organized.

## Product Purpose

Elio helps owners manage business records, notice important work, prepare customer follow-ups, review proposed actions, and understand what has happened. Success means less time spent on repetitive operations while the owner retains control of consequential decisions.

## Positioning

Elio combines a practical small-business workspace with an AI assistant that can prepare useful drafts and summaries from the business's saved records. Important actions remain visible for owner review; Elio does not claim an action happened unless the system records its result.

## Operating Context

Elio is being rebuilt as a connected owner workspace. Its public site describes invoicing, scheduling, payroll, MCP, and a personal AI Agent as one owner-reviewed flow. Account creation and setup collect a business profile, areas of interest, and the owner's starting review preference. The authenticated home brings new modules together with existing customer, task, decision, and activity records.

This checkout contains additive invoice, appointment, and manual payroll models. The migration must be applied to the intended Supabase project before those pages can store data; the AI Assistant Edge Function must also be redeployed to answer from these new record types. Source presence alone does not establish hosted availability.

## Capabilities and Constraints

- The frontend is vanilla HTML, CSS, and ES modules, with Supabase authentication, Postgres, and row-level security. Static pages and serverless endpoints are configured for Vercel.
- Customer, task, approval, activity, MCP/OAuth, and AI follow-up capabilities existed before this rebuild and remain available in code.
- Invoices track drafts and manually recorded issued/paid/void statuses. Elio does not email invoices, collect payments, or verify payment.
- Scheduling stores appointments and supports manual completion/cancellation. It does not sync an external calendar by itself.
- Payroll stores owner-entered draft values for review. It does not calculate tax or net pay, file payroll, or transfer money; do not store bank or government identity numbers.
- The AI Agent answers questions from records when the updated Edge Function is deployed. An owner can review a suggestion as a task before saving; chat responses do not directly mutate business records.
- MCP availability depends on the existing OAuth server, user consent, configured scopes, and provider setup. Do not imply a tool is connected unless the service confirms it.
- Provider secrets must remain server-side. Live deployment and configuration status are not confirmed by repository code alone.
- Do not imply that drafts were sent, tasks were completed, integrations are connected, or metrics are real unless the underlying service confirms it. Label fictional or sample data.
- Pricing, customer testimonials, quantified outcomes, and production deployment status are not established in this repository and must not be invented.

## Brand Commitments

- Product name: Elio.
- Product tagline: “Your Business. Your AI Team. Your Time Back.”
- Product voice: calm, direct, practical, and honest about what is available.
- The existing Elio logo is `elio-logo.jpeg`.

## Evidence on Hand

- The checked-out product pages, services, and database migration sources are available in this repository.
- The new module schema is source-only until migration `012_owner_workspace.sql` is applied to the intended Supabase project.
- No approved testimonials, customer logos, benchmarks, pricing, or independently verified production claims are established in this repository.

## Product Principles

1. Make the next useful business action easy to find.
2. Keep the owner in control of consequential actions.
3. Ground activity, metrics, and AI answers in real records; label illustrative content.
4. Keep new modules additive so existing business records are preserved.

## Accessibility & Inclusion

Use semantic HTML, keyboard-operable controls, visible focus, readable contrast, responsive layouts, and reduced-motion support. Keep essential product information and actions available without relying on 3D rendering.
