import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import ts from 'typescript'

function loadActions(file, imports, env = {}) {
  const module = { exports: {} }
  const { outputText } = ts.transpileModule(readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  })
  runInNewContext(outputText, {
    module, exports: module.exports, console, process: { env }, crypto: { randomUUID },
    fetch: () => { throw new Error('Live network is disabled') },
    require(name) {
      assert.ok(Object.hasOwn(imports, name), `Unexpected dependency: ${name}`)
      return imports[name]
    },
  })
  return module.exports
}

const tenant = {
  id: 'fixture-company', active: true, is_test: false, account_kind: 'client', retired_at: null,
  name: 'Fixture Company', email: 'owner@example.test', phone: '5550100', plan: 'found_pro',
}
const form = new FormData()
for (const [key, value] of Object.entries({
  company_id: tenant.id, name: 'Fixture Visitor', phone: '5550101', email: 'visitor@example.test',
  date: '2026-12-12', time: '14:00', message: 'Fixture inquiry',
})) form.set(key, value)

function submissionFixture({ company = tenant, existingContact = false, spam = false } = {}) {
  const writes = []
  const emails = []
  const alerts = []
  const database = {
    from(table) {
      const filters = {}
      return {
        select() { return this },
        eq(field, value) { filters[field] = value; return this },
        or(expression) { filters.account_kind_predicate = expression; return this },
        is(field, value) { filters[field] = value; return this },
        async single() {
          assert.equal(table, 'companies')
          assert.deepEqual(filters, {
            id: tenant.id, active: true, is_test: false,
            account_kind_predicate: 'account_kind.is.null,account_kind.neq.test', retired_at: null,
          })
          const eligible = company.active && company.is_test === false &&
            company.account_kind !== 'test' && company.retired_at === null
          return { data: eligible ? company : null }
        },
        async maybeSingle() {
          assert.equal(table, 'contacts')
          assert.deepEqual(filters, { company_id: tenant.id, email: 'visitor@example.test' })
          return { data: existingContact ? { id: 'fixture-contact' } : null }
        },
        async insert(record) {
          assert.equal(record.company_id, tenant.id)
          writes.push({ table, record })
          return { error: null }
        },
      }
    },
  }
  const actions = loadActions('src/app/actions/leads.ts', {
    '@/lib/supabase/server': { createClient: async () => ({ from(table) {
      assert.equal(table, 'companies')
      return database.from(table)
    } }) },
    '@/lib/supabase/admin': { createAdminClient: () => ({ from(table) {
      assert.ok(table === 'leads' || table === 'contacts')
      return database.from(table)
    } }) },
    'next/headers': { headers: async () => new Headers() },
    '@/lib/emailLog': { sendTrackedEmail: async (email) => { emails.push(email) } },
    'next/server': { after: (task) => { alerts.push(task) } },
    '@/lib/server/pushNotifications': { notifyBusinessOwners: async () => {} },
    '@/lib/emailBuilders': {
      buildLeadEmail: () => '', buildAutoReplyEmail: () => '',
      buildReservationEmail: () => '', buildReservationAutoReply: () => '',
    },
    '@/lib/dashboard/requestKinds': {
      normalizeSubmittedRequestSource: () => 'website', normalizeSubmittedRequestType: () => 'inquiry',
    },
    '@/lib/security/rateLimit': { checkPublicRateLimit: () => ({ allowed: true }) },
    '@/lib/security/spamGuard': { checkLeadSpam: () => ({ isSpam: spam }) },
  })
  return { actions, writes, emails, alerts }
}

for (const action of ['submitLead', 'submitReservation']) {
  const fresh = submissionFixture()
  assert.equal((await fresh.actions[action](null, form)).success, true)
  assert.deepEqual(fresh.writes.map(({ table }) => table), ['leads', 'contacts'])
  assert.equal(fresh.emails.length, 2)
  assert.equal(fresh.alerts.length, 1)

  const duplicate = submissionFixture({ existingContact: true })
  assert.equal((await duplicate.actions[action](null, form)).success, true)
  assert.deepEqual(duplicate.writes.map(({ table }) => table), ['leads'])

  const flagged = submissionFixture({ spam: true })
  assert.equal((await flagged.actions[action](null, form)).success, true)
  assert.equal(flagged.writes.length, 1)
  assert.equal(flagged.writes[0].record.status, 'spam')
  assert.equal(flagged.emails.length, 0)
  assert.equal(flagged.alerts.length, 0)

  for (const override of [{ is_test: true }, { account_kind: 'test' }, { active: false }, { retired_at: '2026-12-05' }]) {
    const blocked = submissionFixture({ company: { ...tenant, ...override } })
    assert.equal((await blocked.actions[action](null, form)).success, false)
    assert.equal(blocked.writes.length, 0)
    assert.equal(blocked.emails.length, 0)
  }
}

function photoActions(authenticated) {
  let downloads = 0
  const actions = loadActions('src/app/admin/photos/actions.ts', {
    'next/headers': {},
    '../lib': {
      async requireAdmin() { if (!authenticated) throw new Error('Not authorized') },
      getAdminClient: () => ({ storage: { from: () => ({
        async download() {
          downloads++
          return { data: new Blob([JSON.stringify({ photos: [{ url: 'https://example.test/photo' }] })]) }
        },
      }) } }),
    },
  })
  return { actions, countDownloads: () => downloads }
}

const anonymous = photoActions(false)
for (const [name, action] of Object.entries(anonymous.actions)) {
  if (name !== 'adminLogin') await assert.rejects(action('home_services'), /Not authorized/, name)
}
assert.equal(await anonymous.actions.adminLogin(undefined), false)
assert.equal(anonymous.countDownloads(), 0)
const operator = photoActions(true)
assert.deepEqual(Array.from(await operator.actions.getApprovedUrls('home_services')), ['https://example.test/photo'])
assert.equal(operator.countDownloads(), 1)
console.log('Incident containment fixtures passed: public forms, tenant denial, spam, contact dedupe, operator authorization')
