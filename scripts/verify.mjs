import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import AxeBuilder from '@axe-core/playwright'

const baseURL = process.env.PORTFOLIO_URL || 'http://127.0.0.1:5186'
const baseOrigin = new URL(baseURL).origin
await mkdir('.qa', { recursive: true })
const browser = await chromium.launch({ headless: true })
const failures = []
let checks = 0
const verify = (condition, message) => {
  assert.ok(condition, message)
  checks += 1
}

try {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    colorScheme: 'light'
  })
  // Exercise the copy control without changing the user's system clipboard.
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (value) => {
          window.__copiedEmail = value
        }
      }
    })
  })
  const page = await context.newPage()
  page.on('pageerror', (error) => failures.push(error.message))
  page.on('response', (response) => {
    if (response.url().startsWith(baseOrigin) && response.status() >= 400) {
      failures.push(`${response.status()} ${response.url()}`)
    }
  })
  const response = await page.goto(baseURL, { waitUntil: 'networkidle' })
  verify(response.status() === 200, 'Homepage must respond successfully')
  await page.evaluate(() => document.fonts.ready)
  verify((await page.locator('h1').count()) === 1, 'Page must have one primary heading')
  verify((await page.getByRole('main').count()) === 1, 'Main content landmark must exist')
  verify(!/rekara/i.test(await page.locator('body').innerText()), 'Rekara must not appear')
  verify(
    await page.getByRole('heading', { name: 'Zen Nail & Head Spa', exact: true }).isVisible(),
    'Zen project must be present'
  )
  verify(
    (await page.getByRole('heading', { name: 'XDA-Developers', exact: true }).count()) >= 1,
    'XDA work must remain'
  )

  const resume = await context.request.get(`${baseOrigin}/resume/John-Dinh-Resume.pdf`)
  verify(
    (await page.title()) === 'John Dinh | Full-stack Software Engineer',
    'Title must match the positioning'
  )
  const introduction = await page.locator('.hero-description').innerText()
  for (const phrase of [
    'nine years',
    'React, TypeScript, Node.js',
    'maintained Spring Boot',
    'from a legacy Java/Spring Boot API to a Node.js/Express REST API'
  ]) {
    verify(introduction.includes(phrase), `The introduction must cover: ${phrase}`)
  }
  const skills = (await page.locator('.skills-list dd').allTextContents()).flatMap((group) =>
    group.split(', ')
  )
  for (const skill of [
    'Java',
    'Spring Boot',
    'NestJS',
    'Prisma',
    'Vite',
    'MUI',
    'React Query',
    'Storybook',
    'Algolia',
    'AWS Lambda'
  ]) {
    verify(skills.includes(skill), `Skills must include the confirmed scope: ${skill}`)
  }
  const availability = await page.locator('.hero-availability').innerText()
  verify(
    availability.includes('Remote') &&
      availability.includes('hybrid') &&
      availability.includes('US relocation'),
    'Availability must reflect remote/hybrid roles and openness to US relocation'
  )
  const contactText = await page.locator('.contact-section > p').innerText()
  verify(
    contactText.includes('relocation within the US') && !contactText.includes('near West Chester'),
    'Contact availability must match the nationwide preference'
  )
  const jobs = page.locator('.experience-list > li')
  verify((await jobs.count()) === 4, 'All four roles must be present')
  for (const [company, role, dates, highlights] of [
    [
      'The Institutes',
      'Full Stack React Developer',
      'Feb 2022–Nov 2026',
      [
        'replaced Oracle-based workflows',
        'from a legacy Java/Spring Boot API to a Node.js/Express REST API',
        'internal publishing workflow for state-specific course packages',
        'Implemented AWS Lambda functions',
        'assisted with SOC 2 security audit preparation',
        'MUI, React Query, Storybook and Playwright',
        'reusable full-stack JavaScript framework for Omni forms'
      ]
    ],
    [
      'XDA-Developers',
      'Lead React Developer',
      'Nov 2020–Nov 2021',
      [
        'ad performance and sponsored-product commissions',
        'responsive subdomains',
        'Jest',
        'executive stakeholders'
      ]
    ],
    [
      'Pocketnow',
      'Full Stack Developer',
      'Jan 2019–Dec 2020',
      [
        'Fabric and Docker',
        'Translated Adobe XD designs',
        'real-time data fetching',
        'Linux server environments and NGINX'
      ]
    ],
    [
      'Client Projects via Upwork',
      'Freelance Developer',
      'Nov 2017–Jan 2019',
      [
        'Built and maintained websites for freelance clients',
        'Docker environments for WordPress development'
      ]
    ]
  ]) {
    const job = jobs.filter({ has: page.getByRole('heading', { name: company, exact: true }) })
    verify((await job.locator('.experience-role').innerText()) === role, `${company}: keep title`)
    verify((await job.locator('.experience-date').innerText()) === dates, `${company}: keep dates`)
    const bullets = await job.locator('.experience-description > li').allTextContents()
    verify(bullets.length === highlights.length, `${company}: include all resume bullets`)
    for (const [index, phrase] of highlights.entries()) {
      verify(
        bullets[index].toLowerCase().includes(phrase.toLowerCase()),
        `${company}: bullet ${index + 1} must cover ${phrase}`
      )
    }
  }
  verify(
    (resume.headers()['content-type'] || '').includes('application/pdf'),
    'Resume must be served with the PDF content type'
  )
  verify(
    createHash('sha256')
      .update(await resume.body())
      .digest('hex') === '533502418e0a90b18688a992f41a1078f183e99c03bb07a3481cb0c67881cfa0',
    'Resume bytes must match the reviewed public PDF'
  )
  verify(resume.ok(), 'Resume must be available')
  verify(
    (await resume.body()).subarray(0, 5).toString() === '%PDF-',
    'Resume must be an actual PDF'
  )
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download resume', exact: true }).click()
  const download = await downloadPromise
  verify(
    download.suggestedFilename() === 'John-Dinh-Resume.pdf',
    'Download filename must be correct'
  )

  for (const width of [1440, 1280, 1024, 768, 760, 390, 375, 320]) {
    await page.setViewportSize({ width, height: 1000 })
    await page.evaluate(() => window.scrollTo(0, 0))
    const overflow = await page.evaluate(() => ({
      document: document.documentElement.scrollWidth,
      viewport: innerWidth
    }))
    verify(overflow.document <= overflow.viewport + 1, `No horizontal overflow at ${width}px`)
    const heading = await page.locator('h1').boundingBox()
    verify(heading.x >= 0 && heading.x + heading.width <= width + 1, `Hero must fit at ${width}px`)
    const contact = await page
      .locator('.contact-email')
      .evaluate((element) => ({ client: element.clientWidth, scroll: element.scrollWidth }))
    verify(contact.scroll <= contact.client + 1, `Email must fit at ${width}px`)
    const experienceFits = await jobs.evaluateAll((rows) =>
      rows.every((row, index) => {
        const bounds = row.getBoundingClientRect()
        const list = row.querySelector('.experience-description')
        const nextTop = rows[index + 1]?.getBoundingClientRect().top ?? Infinity
        return (
          list.scrollWidth <= list.clientWidth + 1 &&
          list.scrollHeight <= list.clientHeight + 1 &&
          list.getBoundingClientRect().bottom <= bounds.bottom &&
          bounds.bottom <= nextTop
        )
      })
    )
    verify(experienceFits, `Experience bullets must fit without overlap at ${width}px`)
    const typographyAndControls = await page.evaluate(() => ({
      narrativeSizes: [
        ...document.querySelectorAll(
          '.hero-description, .project-copy .project-summary, .project-outcome, .experience-description > li, .contact-section > p'
        )
      ].map((element) => parseFloat(getComputedStyle(element).fontSize)),
      controlHeights: [...document.querySelectorAll('a, button, select')]
        .filter((element) => {
          const box = element.getBoundingClientRect()
          return box.width > 0 && box.height > 0 && element.className !== 'skip-link'
        })
        .map((element) => element.getBoundingClientRect().height)
    }))
    verify(
      typographyAndControls.narrativeSizes.every((size) => size >= 16),
      `Narrative text must be at least 16px at ${width}px`
    )
    verify(
      typographyAndControls.controlHeights.every((height) => height >= 44),
      `Visible controls must be at least 44px tall at ${width}px`
    )
  }

  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto(baseURL, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  verify(
    (await page.locator('[data-project]').first().getAttribute('data-project')) === 'prelicensing',
    'Prelicensing must lead the project list'
  )
  const firstProject = await page.locator('[data-project="prelicensing"] h3').boundingBox()
  verify(
    firstProject.y + firstProject.height <= 1000,
    'First project heading must appear in the first desktop viewport'
  )
  await page.screenshot({ path: '.qa/desktop.png', fullPage: true })
  for (const [buttonName, title] of [
    ['Prelicensing project details', 'State-specific prelicensing education'],
    ['Omni project details', 'Omni at The Institutes'],
    ['View Zen Nail & Head Spa project', 'Zen Nail & Head Spa'],
    ['View XDA-Developers project', 'XDA-Developers']
  ]) {
    const trigger = page.getByRole('button', { name: buttonName, exact: true })
    await trigger.click()
    const dialog = page.getByRole('dialog')
    verify(await dialog.isVisible(), `${title} dialog must open`)
    verify(
      await dialog.getByRole('heading', { name: title, exact: true }).isVisible(),
      `${title} heading must be visible`
    )
    if (title === 'Omni at The Institutes') {
      const copy = await dialog.innerText()
      for (const phrase of [
        'full-stack JavaScript framework',
        'GitHub Copilot agents',
        'generated features following its syntax',
        'six additional developers',
        '8–10 files to two'
      ]) {
        verify(copy.includes(phrase), `Omni must preserve the supported detail: ${phrase}`)
      }
      verify(
        !/80%|SOC 2 certified|AWS infrastructure/i.test(copy),
        'Omni must not use the estimated percentage or imply unsupported cloud/compliance ownership'
      )
    }
    if (title === 'State-specific prelicensing education') {
      const copy = await dialog.innerText()
      for (const phrase of [
        'React and TypeScript',
        'APIs',
        'loading or unavailable',
        'cannot be loaded'
      ]) {
        verify(copy.includes(phrase), `Prelicensing must show the shipped workflow: ${phrase}`)
      }
      await page.screenshot({ path: '.qa/prelicensing-dialog.png' })
    }
    verify(
      (await dialog.evaluate((element) => element.scrollTop)) === 0,
      'Project must open at the beginning'
    )
    const images = await dialog.locator('img').evaluateAll((elements) =>
      Promise.all(
        elements.map(async (image) => {
          await image.decode()
          return {
            actual: image.clientWidth / image.clientHeight,
            natural: image.naturalWidth / image.naturalHeight
          }
        })
      )
    )
    verify(
      images.every((image) => Math.abs(image.actual - image.natural) < 0.02),
      'Project screenshots must preserve their proportions'
    )
    if (title === 'Zen Nail & Head Spa') await page.screenshot({ path: '.qa/zen-dialog.png' })
    for (let index = 0; index < 8; index++) await page.keyboard.press('Tab')
    verify(
      await page.evaluate(() => document.querySelector('dialog').contains(document.activeElement)),
      'Keyboard focus must stay inside the modal'
    )
    const dialogAxe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze()
    verify(
      dialogAxe.violations.length === 0,
      `Dialog accessibility: ${JSON.stringify(dialogAxe.violations.map((x) => ({ id: x.id, nodes: x.nodes.map((n) => n.target) })))}`
    )
    await page.keyboard.press('Escape')
    verify(!(await dialog.isVisible()), `${title} must close with Escape`)
    verify(
      await trigger.evaluate((element) => element === document.activeElement),
      'Focus must return to the project trigger'
    )
  }

  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(baseURL, { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Open navigation' }).click()
  verify(
    (await page.getByRole('button', { name: 'Close navigation' }).getAttribute('aria-expanded')) ===
      'true',
    'Mobile menu must announce expanded state'
  )
  await page
    .locator('#primary-navigation')
    .getByRole('link', { name: 'Projects', exact: true })
    .click()
  verify(
    (await page.getByRole('button', { name: 'Open navigation' }).getAttribute('aria-expanded')) ===
      'false',
    'Mobile menu must close after navigation'
  )
  verify(new URL(page.url()).hash === '#work', 'Mobile work link must navigate')
  await page.getByRole('button', { name: 'Open navigation' }).click()
  await page.keyboard.press('Escape')
  verify(
    (await page.getByRole('button', { name: 'Open navigation' }).getAttribute('aria-expanded')) ===
      'false',
    'Mobile menu must close with Escape'
  )

  await page.locator('#contact').scrollIntoViewIfNeeded()
  await page.getByRole('button', { name: 'Copy email address' }).click()
  verify(
    (await page.evaluate(() => window.__copiedEmail)) === 'john@johndinh.dev',
    'Copy email must copy the correct address'
  )
  verify(
    await page.getByRole('button', { name: 'Email copied' }).isVisible(),
    'Copy feedback must be visible'
  )
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.screenshot({ path: '.qa/mobile.png', fullPage: true })

  const mobileAxe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze()
  verify(
    mobileAxe.violations.length === 0,
    `Mobile accessibility: ${JSON.stringify(mobileAxe.violations.map((x) => ({ id: x.id, nodes: x.nodes.map((n) => n.target) })))}`
  )
  await page.setViewportSize({ width: 1440, height: 1000 })
  const desktopAxe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze()
  verify(
    desktopAxe.violations.length === 0,
    `Desktop accessibility: ${JSON.stringify(desktopAxe.violations.map((x) => ({ id: x.id, nodes: x.nodes.map((n) => n.target) })))}`
  )
  const theme = page.getByRole('combobox', { name: 'Theme', exact: true })
  const background = () =>
    page.locator('html').evaluate((element) => getComputedStyle(element).backgroundColor)
  const light = await background()
  verify((await theme.inputValue()) === 'system', 'The theme must default to System')
  await page.emulateMedia({ colorScheme: 'dark' })
  const dark = await background()
  verify(dark !== light, 'System mode must follow a dark preference without reloading')
  await theme.selectOption('dark')
  await page.emulateMedia({ colorScheme: 'light' })
  await page.reload({ waitUntil: 'networkidle' })
  verify(
    (await theme.inputValue()) === 'dark' && (await background()) === dark,
    'Dark override must survive reload and take precedence over the system'
  )
  await theme.selectOption('light')
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.reload({ waitUntil: 'networkidle' })
  verify(
    (await theme.inputValue()) === 'light' && (await background()) === light,
    'Light override must survive reload and take precedence over the system'
  )
  await theme.selectOption('system')
  verify(
    (await background()) === dark &&
      (await page.evaluate(() => localStorage.getItem('portfolio-theme'))) === null,
    'System mode must clear the saved override and apply the current preference'
  )
  await page.screenshot({ path: '.qa/dark-desktop.png' })
  const darkDesktopAxe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze()
  verify(darkDesktopAxe.violations.length === 0, 'Dark desktop accessibility must pass')
  await page.getByRole('button', { name: 'Omni project details', exact: true }).click()
  const darkDialogAxe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze()
  verify(darkDialogAxe.violations.length === 0, 'Dark project dialog accessibility must pass')
  await page.keyboard.press('Escape')
  await page.setViewportSize({ width: 320, height: 844 })
  verify(await theme.isVisible(), 'The theme control must be visible at 320px')
  await page.getByRole('button', { name: 'Open navigation' }).click()
  const darkMobileAxe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze()
  verify(darkMobileAxe.violations.length === 0, 'Dark mobile navigation accessibility must pass')
  await page.keyboard.press('Escape')
  await page.emulateMedia({ colorScheme: 'light' })
  verify((await background()) === light, 'System mode must resume following preference changes')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  verify(
    (await page.locator('html').evaluate((element) => getComputedStyle(element).scrollBehavior)) ===
      'auto',
    'Reduced motion must disable smooth scrolling'
  )
  verify(
    failures.length === 0,
    `No browser errors or failed local resources: ${failures.join(', ')}`
  )
  await writeFile(
    '.qa/report.json',
    JSON.stringify(
      { checks, viewports: 8, engine: 'Chromium', axeViolations: 0, errors: failures },
      null,
      2
    ) + '\n'
  )
  console.log(
    `Passed ${checks} checks across 8 viewports, theme selection, project dialogs, mobile navigation, resume download, copy feedback, reduced motion, and automated accessibility scans.`
  )
} finally {
  await browser.close()
}
