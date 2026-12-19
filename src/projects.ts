export type ProjectId = 'prelicensing' | 'omni' | 'zen' | 'xda'

export interface Project {
  id: ProjectId
  title: string
  category: string
  role: string
  summary: string
  context: string
  contributions: string[]
  result: string
  tags: string[]
  url?: string
  urlLabel?: string
}

export const projects: Record<ProjectId, Project> = {
  prelicensing: {
    id: 'prelicensing',
    title: 'State-specific prelicensing education',
    category: 'The Institutes · Production Drupal site',
    role: 'Full Stack React Developer',
    summary:
      'Launched state-specific prelicensing products on the production Drupal site. The responsive React and TypeScript interface helps learners find course packages and licensing requirements for their state.',
    context:
      'Course availability and licensing requirements vary by state. The workflow lets learners choose a state and see the options and requirements that apply to them.',
    contributions: [
      'Launched new state-specific products on the production Drupal site.',
      'The React and TypeScript workflow uses APIs to retrieve course packages and licensing requirements.',
      'The interface shows when packages are loading or unavailable and reports when licensing requirements cannot be loaded.'
    ],
    result:
      'Learners can browse the packages and licensing requirements for their state on desktop or mobile.',
    tags: ['React', 'TypeScript', 'Drupal', 'API integration']
  },
  omni: {
    id: 'omni',
    title: 'Omni at The Institutes',
    category: 'The Institutes · Internal software',
    role: 'Full stack developer · Omni development lead',
    summary:
      'Led the move of legacy Oracle-based workflows into a React and Node.js/Express admin platform for billing, student access, customer outreach, and product setup.',
    context:
      'Omni brought administrative workflows into one place. New forms originally required changes across eight to ten files.',
    contributions: [
      'Led development of Omni’s admin tools and form architecture.',
      'Designed a full-stack JavaScript framework connecting React components with their associated backend behavior.',
      'Used GitHub Copilot agents to research reusable patterns, built the framework with AI assistance, and generated features following its syntax.',
      'Standardized how developers added new forms to Omni.'
    ],
    result:
      'The framework helped the team onboard six additional developers. Adding a new form went from 8–10 files to two.',
    tags: ['React', 'Node.js / Express', 'JavaScript framework', 'GitHub Copilot']
  },
  zen: {
    id: 'zen',
    title: 'Zen Nail & Head Spa',
    category: 'Client website',
    role: 'Design, development, booking integration & deployment',
    summary:
      'Designed, developed, and deployed a website for a West Chester salon, including responsive layouts, service information, and Boulevard booking and gift-card links.',
    context:
      'Zen Nail & Head Spa needed a website presenting its services, location, and appointment options. I handled the design, development, booking integration, and deployment.',
    contributions: [
      'Designed and developed the website, including the responsive desktop and mobile experience.',
      'Organized nail, lash, and head spa services with location and contact information.',
      'Integrated Boulevard appointment-booking and gift-card links.',
      'Handled deployment of the finished website.'
    ],
    result:
      'Delivered a responsive website with service details, appointment booking links, and gift-card access.',
    tags: ['UI / UX design', 'Responsive development', 'Booking integration', 'Deployment'],
    url: 'https://nailandheadspa.com/',
    urlLabel: 'Visit nailandheadspa.com'
  },
  xda: {
    id: 'xda',
    title: 'XDA-Developers',
    category: 'XDA-Developers · Publishing',
    role: 'Lead React Developer · 2020–2021',
    summary:
      'Built an internal React and GraphQL analytics app that brought ad performance and sponsored-product commissions together so the team could identify its most profitable partners.',
    context:
      'XDA-Developers needed reporting on advertising and sponsorship performance, along with a dedicated website for its Huawei partnership.',
    contributions: [
      'Designed and developed an internal analytics application using React and GraphQL.',
      'Connected sponsored-product commissions and advertising performance so the business could identify its most profitable partners.',
      'Designed and developed the Huawei partnership subdomain to support contractual deliverables.'
    ],
    result:
      'Supported partner profitability analysis and delivered the Huawei partnership website.',
    tags: ['React', 'GraphQL', 'Analytics', 'Partner experiences'],
    url: 'https://www.xda-developers.com/',
    urlLabel: 'Visit XDA-Developers'
  }
}
