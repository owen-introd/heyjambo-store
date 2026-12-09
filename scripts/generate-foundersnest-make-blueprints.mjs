import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  CUSTOMERIO_WORKFLOW_CATALOG,
  MAKE_SCENARIO_PLAN,
  REPO_SCHEDULED_JOBS,
} from '../src/lib/automation/foundersnestLifecycle.js';

const root = join(process.cwd(), 'config', 'makecom', 'foundersnest');
const blueprintsDir = join(root, 'blueprints');

mkdirSync(blueprintsDir, { recursive: true });

const designer = (x, y, name) => ({
  designer: { x, y, name },
});

function blueprint(name, flow, extra = {}) {
  return {
    name,
    flow,
    metadata: {
      version: 1,
      scenario: {
        roundtrips: 1,
        maxErrors: 3,
        autoCommit: true,
        autoCommitTriggerLast: true,
        sequential: false,
        confidential: false,
        dataloss: false,
        dlq: false,
        freshVariables: false,
      },
    },
    ...extra,
  };
}

function webhook(id, name, hookToken, x, y) {
  return {
    id,
    module: 'gateway:CustomWebHook',
    version: 1,
    parameters: {
      hook: hookToken,
      maxResults: 1,
    },
    mapper: {},
    metadata: designer(x, y, name),
  };
}

function setVariables(id, name, variables, x, y) {
  return {
    id,
    module: 'util:SetVariables',
    version: 1,
    mapper: {
      variables: variables.map(([name, value]) => ({ name, value })),
      scope: 'roundtrip',
    },
    metadata: designer(x, y, name),
  };
}

function http(id, name, {
  method = 'get',
  url,
  headers = [],
  qs = [],
  bodyType = 'raw',
  contentType = 'application/json',
  data = '',
  parseResponse = true,
  timeout = '10',
} = {}, x, y, filter) {
  const module = {
    id,
    module: 'http:ActionSendData',
    version: 3,
    parameters: {
      handleErrors: true,
      useNewZLibDeCompress: true,
    },
    mapper: {
      ca: '',
      qs,
      url,
      method,
      headers,
      timeout,
      gzip: true,
      bodyType,
      contentType,
      data,
      parseResponse,
      followRedirect: true,
      useQuerystring: false,
      serializeUrl: false,
      shareCookies: false,
      rejectUnauthorized: true,
      followAllRedirects: false,
      useMtls: false,
      authPass: '',
      authUser: '',
    },
    metadata: designer(x, y, name),
  };

  if (filter) module.filter = filter;

  return module;
}

function googleSheetsAddRow(id, name, sheetName, values, x, y, filter) {
  const module = {
    id,
    module: 'google-sheets:addRow',
    version: 2,
    parameters: {
      __IMTCONN__: '__GOOGLE_SHEETS_CONNECTION__',
    },
    mapper: {
      spreadsheetId: 'FN_CONFIG.GOOGLE_SHEETS_SPREADSHEET_ID',
      sheetName,
      valueInputOption: 'USER_ENTERED',
      insertDataOption: 'INSERT_ROWS',
      values,
    },
    metadata: designer(x, y, name),
  };

  if (filter) module.filter = filter;

  return module;
}

function googleSheetsSearchRows(id, name, sheetName, query, x, y, filter) {
  const module = {
    id,
    module: 'google-sheets:searchRows',
    version: 2,
    parameters: {
      __IMTCONN__: '__GOOGLE_SHEETS_CONNECTION__',
    },
    mapper: {
      spreadsheetId: 'FN_CONFIG.GOOGLE_SHEETS_SPREADSHEET_ID',
      sheetName,
      query,
      limit: '5000',
      hasHeaders: true,
    },
    metadata: designer(x, y, name),
  };

  if (filter) module.filter = filter;

  return module;
}

function iterator(id, name, array, x, y, filter) {
  const module = {
    id,
    module: 'builtin:BasicFeeder',
    version: 1,
    mapper: { array },
    metadata: designer(x, y, name),
  };

  if (filter) module.filter = filter;

  return module;
}

function router(id, name, routes, x, y) {
  return {
    id,
    module: 'builtin:BasicRouter',
    version: 1,
    metadata: designer(x, y, name),
    routes: routes.map((flow) => ({ flow })),
  };
}

const headers = {
  notion: [
    { name: 'Authorization', value: 'Bearer FN_CONFIG.NOTION_API_KEY' },
    { name: 'Notion-Version', value: '2022-06-28' },
    { name: 'Content-Type', value: 'application/json' },
  ],
  customerIoTrack: [
    { name: 'Authorization', value: 'Basic FN_CONFIG.CUSTOMERIO_TRACK_BASIC_AUTH' },
    { name: 'Content-Type', value: 'application/json' },
  ],
  customerIoApp: [
    { name: 'Authorization', value: 'Bearer FN_CONFIG.CUSTOMERIO_APP_BEARER' },
    { name: 'Content-Type', value: 'application/json' },
  ],
  discord: [
    { name: 'Authorization', value: 'Bot FN_CONFIG.DISCORD_BOT_TOKEN' },
    { name: 'Content-Type', value: 'application/json' },
  ],
  rewardful: [
    { name: 'Authorization', value: 'Bearer FN_CONFIG.REWARDFUL_API_KEY' },
    { name: 'Content-Type', value: 'application/json' },
  ],
  slackJson: [
    { name: 'Content-Type', value: 'application/json' },
  ],
};

const slackWebhookUrl = 'FN_CONFIG.SLACK_WEBHOOK_URL';

const notionBuyerQueryByEmail = `{
  "filter": {
    "property": "Email",
    "email": {
      "equals": "{{2.buyer_email}}"
    }
  },
  "page_size": 1
}`;

const notionBuyerQueryBySaleId = `{
  "filter": {
    "property": "Sale ID",
    "rich_text": {
      "equals": "{{2.sale_id}}"
    }
  },
  "page_size": 1
}`;

const notionCreateBuyer = `{
  "parent": {
    "database_id": "FN_CONFIG.NOTION_BUYERS_DATABASE_ID"
  },
  "properties": {
    "Name": {
      "title": [
        {
          "text": {
            "content": "{{2.buyer_name}}"
          }
        }
      ]
    },
    "Email": {
      "email": "{{2.buyer_email}}"
    },
    "Product": {
      "rich_text": [
        {
          "text": {
            "content": "{{2.product_name}}"
          }
        }
      ]
    },
    "Sale ID": {
      "rich_text": [
        {
          "text": {
            "content": "{{2.sale_id}}"
          }
        }
      ]
    },
    "Purchase Price": {
      "number": {{2.purchase_price}}
    },
    "Currency": {
      "rich_text": [
        {
          "text": {
            "content": "{{2.currency}}"
          }
        }
      ]
    },
    "Source": {
      "select": {
        "name": "{{2.source}}"
      }
    },
    "Affiliate ID": {
      "rich_text": [
        {
          "text": {
            "content": "{{2.affiliate_id}}"
          }
        }
      ]
    },
    "Country": {
      "rich_text": [
        {
          "text": {
            "content": "{{2.ip_country}}"
          }
        }
      ]
    },
    "Purchase Date": {
      "date": {
        "start": "{{2.created_at}}"
      }
    },
    "Tags": {
      "multi_select": [
        {
          "name": "playbook-buyer"
        }
      ]
    },
    "Status": {
      "select": {
        "name": "Active"
      }
    },
    "Repeat Buyer": {
      "checkbox": false
    }
  }
}`;

const notionUpdateBuyerRepeat = `{
  "properties": {
    "Product": {
      "rich_text": [
        {
          "text": {
            "content": "{{2.product_name}}"
          }
        }
      ]
    },
    "Sale ID": {
      "rich_text": [
        {
          "text": {
            "content": "{{2.sale_id}}"
          }
        }
      ]
    },
    "Purchase Price": {
      "number": {{2.purchase_price}}
    },
    "Currency": {
      "rich_text": [
        {
          "text": {
            "content": "{{2.currency}}"
          }
        }
      ]
    },
    "Source": {
      "select": {
        "name": "{{2.source}}"
      }
    },
    "Affiliate ID": {
      "rich_text": [
        {
          "text": {
            "content": "{{2.affiliate_id}}"
          }
        }
      ]
    },
    "Country": {
      "rich_text": [
        {
          "text": {
            "content": "{{2.ip_country}}"
          }
        }
      ]
    },
    "Purchase Date": {
      "date": {
        "start": "{{2.created_at}}"
      }
    },
    "Status": {
      "select": {
        "name": "Active"
      }
    },
    "Repeat Buyer": {
      "checkbox": true
    }
  }
}`;

const notionAppendPurchaseBlock = `{
  "children": [
    {
      "object": "block",
      "type": "paragraph",
      "paragraph": {
        "rich_text": [
          {
            "type": "text",
            "text": {
              "content": "Purchase {{2.sale_id}} | {{2.product_name}} | {{2.currency}}{{2.purchase_price}} | {{2.created_at}}"
            }
          }
        ]
      }
    }
  ]
}`;

const customerIoIdentify = `{
  "email": "{{2.buyer_email}}",
  "first_name": "{{2.first_name}}",
  "plan": "{{2.product_name}}",
  "purchase_date": "{{formatDate(parseDate(2.created_at); \\"X\\")}}",
  "source": "{{2.source}}",
  "affiliate_id": "{{2.affiliate_id}}",
  "country": "{{2.ip_country}}"
}`;

const customerIoPurchaseEvent = `{
  "name": "Purchase Completed",
  "data": {
    "product": "{{2.product_name}}",
    "sale_id": "{{2.sale_id}}",
    "price": "{{2.purchase_price}}",
    "source": "{{2.source}}"
  }
}`;

const discordCreateInvite = `{
  "max_age": 604800,
  "max_uses": 1,
  "temporary": false,
  "unique": true
}`;

function customerIoInviteAttribute(moduleId) {
  return `{
  "discord_invite_url": "https://discord.gg/{{${moduleId}.code}}"
}`;
}

function discordWelcomeMessage(moduleId) {
  return `{
  "content": "Welcome {{2.first_name}}! Your invite link: https://discord.gg/{{${moduleId}.code}} Use this to join the private FoundersNest Grant Buyers community."
}`;
}

function salesSlackMessage(notionModuleId) {
  return `{
  "text": ":money_with_wings: New sale! *{{2.buyer_name}}* bought *{{2.product_name}}* for {{2.currency}}{{2.purchase_price}}\\nSource: {{2.source}} | Country: {{2.ip_country}}\\nNotion: <{{${notionModuleId}.url}}|View record> | Sheets: <https://docs.google.com/spreadsheets/d/FN_CONFIG.GOOGLE_SHEETS_SPREADSHEET_ID|View dashboard>"
}`;
}

const scenario1 = blueprint('FN - Post-Purchase Master Flow', [
  webhook(1, 'Sale Created Intake', '__SET_SALE_WEBHOOK_AFTER_IMPORT__', -1200, 0),
  setVariables(
    2,
    'Normalize Purchase Payload',
    [
      ['buyer_email', '{{ifempty(1.buyer_email; 1.email)}}'],
      ['buyer_name', '{{ifempty(1.buyer_name; ifempty(1.full_name; 1.name))}}'],
      ['first_name', '{{ifempty(get(split(ifempty(1.buyer_name; ifempty(1.full_name; 1.name)); " "); 1); ifempty(1.buyer_name; ifempty(1.full_name; 1.name)))}}'],
      ['product_name', '{{ifempty(1.product_name; ifempty(1.product_permalink; 1.product_id))}}'],
      ['sale_id', '{{ifempty(1.sale_id; ifempty(1.id; 1.order_id))}}'],
      ['purchase_price', '{{ifempty(1.purchase_price; ifempty(1.price; 0))}}'],
      ['currency', '{{ifempty(1.currency; "USD")}}'],
      ['affiliate_id', '{{ifempty(1.affiliate_id; ifempty(1.affiliate; ""))}}'],
      ['created_at', '{{ifempty(1.created_at; formatDate(now; "YYYY-MM-DDTHH:mm:ssZ"))}}'],
      ['ip_country', '{{ifempty(1.ip_country; ifempty(1.country; ""))}}'],
      ['referrer_url', '{{ifempty(1.referrer_url; ifempty(1.referrer; ""))}}'],
      ['source', '{{if(not(empty(ifempty(1.affiliate_id; ifempty(1.affiliate; "")))); "affiliate"; if(contains(lower(ifempty(1.referrer_url; ifempty(1.referrer; ""))); "linkedin"); "linkedin"; if(contains(lower(ifempty(1.referrer_url; ifempty(1.referrer; ""))); "google"); "paid-search"; "organic")))}}'],
    ],
    -980,
    0,
  ),
  http(
    3,
    'Find Buyer in Notion',
    {
      method: 'post',
      url: 'https://api.notion.com/v1/databases/FN_CONFIG.NOTION_BUYERS_DATABASE_ID/query',
      headers: headers.notion,
      data: notionBuyerQueryByEmail,
    },
    -760,
    0,
  ),
  router(
    4,
    'Repeat Buyer Router',
    [
      [
        http(
          5,
          'Update Existing Buyer',
          {
            method: 'patch',
            url: 'https://api.notion.com/v1/pages/{{3.results[1].id}}',
            headers: headers.notion,
            data: notionUpdateBuyerRepeat,
          },
          -500,
          -240,
          {
            name: 'Repeat Buyer',
            conditions: [[{ a: '{{3.results[1].id}}', o: 'exist' }]],
          },
        ),
        http(
          6,
          'Append Purchase History Block',
          {
            method: 'patch',
            url: 'https://api.notion.com/v1/blocks/{{3.results[1].id}}/children',
            headers: headers.notion,
            data: notionAppendPurchaseBlock,
          },
          -280,
          -240,
        ),
        http(
          7,
          'Customer.io Identify',
          {
            method: 'put',
            url: 'https://track.customer.io/api/v1/customers/{{2.buyer_email}}',
            headers: headers.customerIoTrack,
            data: customerIoIdentify,
          },
          -60,
          -240,
        ),
        http(
          8,
          'Customer.io Purchase Event',
          {
            method: 'post',
            url: 'https://track.customer.io/api/v1/customers/{{2.buyer_email}}/events',
            headers: headers.customerIoTrack,
            data: customerIoPurchaseEvent,
          },
          160,
          -240,
        ),
        http(
          9,
          'Create Discord Invite',
          {
            method: 'post',
            url: 'https://discord.com/api/v10/channels/FN_CONFIG.DISCORD_BUYER_CHANNEL_ID/invites',
            headers: headers.discord,
            data: discordCreateInvite,
          },
          380,
          -240,
        ),
        http(
          10,
          'Post Discord Welcome',
          {
            method: 'post',
            url: 'https://discord.com/api/v10/channels/FN_CONFIG.DISCORD_BUYER_CHANNEL_ID/messages',
            headers: headers.discord,
            data: discordWelcomeMessage(9),
          },
          600,
          -240,
        ),
        http(
          11,
          'Customer.io Set Invite Attribute',
          {
            method: 'put',
            url: 'https://track.customer.io/api/v1/customers/{{2.buyer_email}}',
            headers: headers.customerIoTrack,
            data: customerIoInviteAttribute(9),
          },
          820,
          -240,
        ),
        googleSheetsAddRow(
          12,
          'Append Sale to Dashboard',
          'Sales',
          [
            '{{formatDate(parseDate(2.created_at); "MM/DD/YYYY HH:mm")}}',
            '{{2.sale_id}}',
            '{{2.buyer_name}}',
            '{{2.buyer_email}}',
            '{{2.product_name}}',
            '{{2.purchase_price}}',
            '{{2.currency}}',
            '{{2.source}}',
            '{{2.affiliate_id}}',
            '{{2.ip_country}}',
            'true',
          ],
          1040,
          -240,
        ),
        http(
          13,
          'Notify Sales Slack',
          {
            method: 'post',
            url: slackWebhookUrl,
            headers: headers.slackJson,
            data: salesSlackMessage(3),
          },
          1260,
          -240,
        ),
        http(
          14,
          'Forward Affiliate Sale',
          {
            method: 'post',
            url: 'FN_CONFIG.INTERNAL_AFFILIATE_TRACKER_WEBHOOK',
            headers: headers.slackJson,
            data: `{
  "buyer_email": "{{2.buyer_email}}",
  "sale_id": "{{2.sale_id}}",
  "purchase_price": "{{2.purchase_price}}",
  "currency": "{{2.currency}}",
  "affiliate_id": "{{2.affiliate_id}}",
  "created_at": "{{2.created_at}}"
}`,
          },
          1480,
          -240,
          {
            name: 'Affiliate Present',
            conditions: [[{ a: '{{2.affiliate_id}}', o: 'exist' }]],
          },
        ),
      ],
      [
        http(
          15,
          'Create New Buyer',
          {
            method: 'post',
            url: 'https://api.notion.com/v1/pages',
            headers: headers.notion,
            data: notionCreateBuyer,
          },
          -500,
          220,
          {
            name: 'New Buyer',
            conditions: [[{ a: '{{3.results[1].id}}', o: 'notexist' }]],
          },
        ),
        http(
          16,
          'Customer.io Identify',
          {
            method: 'put',
            url: 'https://track.customer.io/api/v1/customers/{{2.buyer_email}}',
            headers: headers.customerIoTrack,
            data: customerIoIdentify,
          },
          -280,
          220,
        ),
        http(
          17,
          'Customer.io Purchase Event',
          {
            method: 'post',
            url: 'https://track.customer.io/api/v1/customers/{{2.buyer_email}}/events',
            headers: headers.customerIoTrack,
            data: customerIoPurchaseEvent,
          },
          -60,
          220,
        ),
        http(
          18,
          'Create Discord Invite',
          {
            method: 'post',
            url: 'https://discord.com/api/v10/channels/FN_CONFIG.DISCORD_BUYER_CHANNEL_ID/invites',
            headers: headers.discord,
            data: discordCreateInvite,
          },
          160,
          220,
        ),
        http(
          19,
          'Post Discord Welcome',
          {
            method: 'post',
            url: 'https://discord.com/api/v10/channels/FN_CONFIG.DISCORD_BUYER_CHANNEL_ID/messages',
            headers: headers.discord,
            data: discordWelcomeMessage(18),
          },
          380,
          220,
        ),
        http(
          20,
          'Customer.io Set Invite Attribute',
          {
            method: 'put',
            url: 'https://track.customer.io/api/v1/customers/{{2.buyer_email}}',
            headers: headers.customerIoTrack,
            data: customerIoInviteAttribute(18),
          },
          600,
          220,
        ),
        googleSheetsAddRow(
          21,
          'Append Sale to Dashboard',
          'Sales',
          [
            '{{formatDate(parseDate(2.created_at); "MM/DD/YYYY HH:mm")}}',
            '{{2.sale_id}}',
            '{{2.buyer_name}}',
            '{{2.buyer_email}}',
            '{{2.product_name}}',
            '{{2.purchase_price}}',
            '{{2.currency}}',
            '{{2.source}}',
            '{{2.affiliate_id}}',
            '{{2.ip_country}}',
            'false',
          ],
          820,
          220,
        ),
        http(
          22,
          'Notify Sales Slack',
          {
            method: 'post',
            url: slackWebhookUrl,
            headers: headers.slackJson,
            data: salesSlackMessage(15),
          },
          1040,
          220,
        ),
        http(
          23,
          'Forward Affiliate Sale',
          {
            method: 'post',
            url: 'FN_CONFIG.INTERNAL_AFFILIATE_TRACKER_WEBHOOK',
            headers: headers.slackJson,
            data: `{
  "buyer_email": "{{2.buyer_email}}",
  "sale_id": "{{2.sale_id}}",
  "purchase_price": "{{2.purchase_price}}",
  "currency": "{{2.currency}}",
  "affiliate_id": "{{2.affiliate_id}}",
  "created_at": "{{2.created_at}}"
}`,
          },
          1260,
          220,
          {
            name: 'Affiliate Present',
            conditions: [[{ a: '{{2.affiliate_id}}', o: 'exist' }]],
          },
        ),
      ],
    ],
    -540,
    0,
  ),
]);

const scenario2 = blueprint('FN - Affiliate Commission Tracker', [
  webhook(1, 'Affiliate Commission Intake', '__SET_AFFILIATE_WEBHOOK_AFTER_IMPORT__', -820, 0),
  setVariables(
    2,
    'Calculate Commission',
    [
      ['affiliate_id', '{{1.affiliate_id}}'],
      ['buyer_email', '{{1.buyer_email}}'],
      ['sale_id', '{{1.sale_id}}'],
      ['purchase_price', '{{1.purchase_price}}'],
      ['currency', '{{ifempty(1.currency; "USD")}}'],
      ['created_at', '{{ifempty(1.created_at; formatDate(now; "YYYY-MM-DDTHH:mm:ssZ"))}}'],
      ['commission', '{{round(mul(1.purchase_price; 0.25); 2)}}'],
    ],
    -580,
    0,
  ),
  http(
    3,
    'Rewardful Conversion API',
    {
      method: 'post',
      url: 'https://api.rewardful.com/v1/conversions',
      headers: headers.rewardful,
      data: `{
  "affiliate_id": "{{2.affiliate_id}}",
  "amount": "{{2.commission}}",
  "sale_id": "{{2.sale_id}}",
  "customer_email": "{{2.buyer_email}}"
}`,
    },
    -340,
    0,
  ),
  googleSheetsAddRow(
    4,
    'Append Affiliate Log',
    'Affiliates',
    [
      '{{formatDate(parseDate(2.created_at); "MM/DD/YYYY HH:mm")}}',
      '{{2.affiliate_id}}',
      '{{2.buyer_email}}',
      '{{2.sale_id}}',
      '{{2.purchase_price}}',
      '{{2.commission}}',
    ],
    -100,
    0,
  ),
  http(
    5,
    'Notify Affiliate Slack',
    {
      method: 'post',
      url: 'FN_CONFIG.SLACK_AFFILIATES_WEBHOOK_URL',
      headers: headers.slackJson,
      data: `{
  "text": ":handshake: Affiliate sale! {{2.affiliate_id}} earned {{2.currency}}{{2.commission}} from {{2.buyer_email}}"
}`,
    },
    140,
    0,
  ),
]);

const scenario3 = blueprint('FN - Refund Cancellation Handler', [
  webhook(1, 'Refund Intake', '__SET_REFUND_WEBHOOK_AFTER_IMPORT__', -980, 0),
  setVariables(
    2,
    'Normalize Refund Payload',
    [
      ['buyer_email', '{{ifempty(1.buyer_email; 1.email)}}'],
      ['sale_id', '{{ifempty(1.sale_id; ifempty(1.id; 1.order_id))}}'],
      ['product_name', '{{ifempty(1.product_name; ifempty(1.product_permalink; 1.product_id))}}'],
      ['refund_amount', '{{ifempty(1.refund_amount; ifempty(1.amount; 0))}}'],
      ['reason', '{{ifempty(1.reason; ifempty(1.refund_reason; ""))}}'],
      ['created_at', '{{ifempty(1.created_at; formatDate(now; "YYYY-MM-DDTHH:mm:ssZ"))}}'],
    ],
    -760,
    0,
  ),
  http(
    3,
    'Find Buyer by Sale ID',
    {
      method: 'post',
      url: 'https://api.notion.com/v1/databases/FN_CONFIG.NOTION_BUYERS_DATABASE_ID/query',
      headers: headers.notion,
      data: notionBuyerQueryBySaleId,
    },
    -520,
    0,
  ),
  http(
    4,
    'Mark Buyer Refunded',
    {
      method: 'patch',
      url: 'https://api.notion.com/v1/pages/{{3.results[1].id}}',
      headers: headers.notion,
      data: `{
  "properties": {
    "Status": {
      "select": {
        "name": "Refunded"
      }
    },
    "Refund Date": {
      "date": {
        "start": "{{2.created_at}}"
      }
    }
  }
}`,
    },
    -280,
    0,
  ),
  http(
    5,
    'Suppress in Customer.io',
    {
      method: 'put',
      url: 'https://track.customer.io/api/v1/customers/{{2.buyer_email}}/suppress',
      headers: headers.customerIoTrack,
      data: '{}',
    },
    -40,
    0,
  ),
  router(
    6,
    'Discord Removal Router',
    [
      [
        http(
          7,
          'Kick Discord Member',
          {
            method: 'delete',
            url: 'https://discord.com/api/v10/guilds/FN_CONFIG.DISCORD_GUILD_ID/members/{{3.results[1].properties.Discord User ID.rich_text[1].plain_text}}',
            headers: headers.discord,
            data: '',
          },
          180,
          -180,
          {
            name: 'Discord User ID Exists',
            conditions: [[{ a: '{{3.results[1].properties.Discord User ID.rich_text[1].plain_text}}', o: 'exist' }]],
          },
        ),
        googleSheetsAddRow(
          8,
          'Append Refund Log',
          'Refunds',
          [
            '{{formatDate(parseDate(2.created_at); "MM/DD/YYYY HH:mm")}}',
            '{{2.sale_id}}',
            '{{2.buyer_email}}',
            '{{2.product_name}}',
            '{{2.refund_amount}}',
            '{{2.reason}}',
          ],
          420,
          -180,
        ),
        http(
          9,
          'Notify Refund Slack',
          {
            method: 'post',
            url: slackWebhookUrl,
            headers: headers.slackJson,
            data: `{
  "text": ":x: Refund issued for {{2.buyer_email}} - Sale {{2.sale_id}}"
}`,
          },
          660,
          -180,
        ),
      ],
      [
        http(
          10,
          'Manual Discord Removal Alert',
          {
            method: 'post',
            url: slackWebhookUrl,
            headers: headers.slackJson,
            data: `{
  "text": ":warning: Refund issued for {{2.buyer_email}} but no Discord User ID was stored. Remove access manually."
}`,
          },
          180,
          160,
          {
            name: 'Discord User ID Missing',
            conditions: [[{ a: '{{3.results[1].properties.Discord User ID.rich_text[1].plain_text}}', o: 'notexist' }]],
          },
        ),
        googleSheetsAddRow(
          11,
          'Append Refund Log',
          'Refunds',
          [
            '{{formatDate(parseDate(2.created_at); "MM/DD/YYYY HH:mm")}}',
            '{{2.sale_id}}',
            '{{2.buyer_email}}',
            '{{2.product_name}}',
            '{{2.refund_amount}}',
            '{{2.reason}}',
          ],
          420,
          160,
        ),
        http(
          12,
          'Notify Refund Slack',
          {
            method: 'post',
            url: slackWebhookUrl,
            headers: headers.slackJson,
            data: `{
  "text": ":x: Refund issued for {{2.buyer_email}} - Sale {{2.sale_id}}"
}`,
          },
          660,
          160,
        ),
      ],
    ],
    180,
    0,
  ),
]);

const scenario4 = blueprint('FN - Weekly Grant Radar Newsletter Broadcast', [
  http(
    1,
    'Fetch Active Buyers',
    {
      method: 'post',
      url: 'https://api.notion.com/v1/databases/FN_CONFIG.NOTION_BUYERS_DATABASE_ID/query',
      headers: headers.notion,
      data: `{
  "filter": {
    "and": [
      {
        "property": "Status",
        "select": {
          "equals": "Active"
        }
      },
      {
        "property": "Tags",
        "multi_select": {
          "contains": "playbook-buyer"
        }
      }
    ]
  },
  "page_size": 100
}`,
    },
    -720,
    0,
  ),
  setVariables(
    2,
    'Count Subscribers',
    [
      ['subscriber_count', '{{length(1.results)}}'],
      ['send_at_ct', '{{formatDate(addDays(now; 1); "YYYY-MM-DD")}}T09:00:00 America/Chicago'],
    ],
    -500,
    0,
  ),
  http(
    3,
    'Trigger Grant Radar Campaign',
    {
      method: 'post',
      url: 'https://api.customer.io/v1/campaigns/FN_CONFIG.CUSTOMERIO_GRANT_RADAR_CAMPAIGN_ID/triggers',
      headers: headers.customerIoApp,
      data: `{
  "data": {
    "segment_tag": "playbook-buyer",
    "subscriber_count": "{{2.subscriber_count}}",
    "requested_send_window": "{{2.send_at_ct}}"
  }
}`,
    },
    -280,
    0,
  ),
  http(
    4,
    'Notify Content Slack',
    {
      method: 'post',
      url: 'FN_CONFIG.SLACK_CONTENT_WEBHOOK_URL',
      headers: headers.slackJson,
      data: `{
  "text": ":newspaper: Grant Radar queued for Tuesday 9am CT. {{2.subscriber_count}} subscribers in segment."
}`,
    },
    -60,
    0,
  ),
]);

const scenario5 = blueprint('FN - 30-Day Upsell Trigger', [
  http(
    1,
    'Find 30-Day Buyers',
    {
      method: 'post',
      url: 'https://api.notion.com/v1/databases/FN_CONFIG.NOTION_BUYERS_DATABASE_ID/query',
      headers: headers.notion,
      data: `{
  "filter": {
    "and": [
      {
        "property": "Purchase Date",
        "date": {
          "equals": "{{formatDate(addDays(now; -30); \\"YYYY-MM-DD\\")}}"
        }
      },
      {
        "property": "Status",
        "select": {
          "equals": "Active"
        }
      },
      {
        "property": "Upsell Sent",
        "checkbox": {
          "equals": false
        }
      }
    ]
  },
  "page_size": 100
}`,
    },
    -820,
    0,
  ),
  setVariables(
    2,
    'Count Eligible Buyers',
    [['count', '{{length(1.results)}}']],
    -600,
    0,
  ),
  iterator(
    3,
    'Iterate Eligible Buyers',
    '{{1.results}}',
    -380,
    0,
    {
      name: 'Has Buyers',
      conditions: [[{ a: '{{2.count}}', b: '0', o: 'number:greater' }]],
    },
  ),
  http(
    4,
    'Customer.io Upsell Event',
    {
      method: 'post',
      url: 'https://track.customer.io/api/v1/customers/{{3.properties.Email.email}}/events',
      headers: headers.customerIoTrack,
      data: `{
  "name": "Upsell Eligible",
  "data": {
    "days_since_purchase": 30
  }
}`,
    },
    -160,
    0,
  ),
  http(
    5,
    'Mark Upsell Sent in Notion',
    {
      method: 'patch',
      url: 'https://api.notion.com/v1/pages/{{3.id}}',
      headers: headers.notion,
      data: `{
  "properties": {
    "Upsell Sent": {
      "checkbox": true
    },
    "Upsell Sent Date": {
      "date": {
        "start": "{{formatDate(now; \\"YYYY-MM-DD\\")}}"
      }
    }
  }
}`,
    },
    60,
    0,
  ),
  http(
    6,
    'Notify Sales Slack',
    {
      method: 'post',
      url: slackWebhookUrl,
      headers: headers.slackJson,
      data: `{
  "text": ":alarm_clock: {{2.count}} buyers hit 30-day upsell trigger today."
}`,
    },
    280,
    0,
  ),
]);

const scenario6 = blueprint('FN - Referral Thank-You Flow', [
  webhook(1, 'Rewardful Referral Converted', '__SET_REWARDFUL_WEBHOOK_AFTER_IMPORT__', -980, 0),
  setVariables(
    2,
    'Normalize Referral Payload',
    [
      ['referrer_email', '{{ifempty(1.referrer_email; ifempty(1.affiliate.email; ""))}}'],
      ['referred_email', '{{ifempty(1.referred_email; ifempty(1.customer.email; ""))}}'],
      ['commission_amount', '{{ifempty(1.commission_amount; ifempty(1.amount; 0))}}'],
    ],
    -760,
    0,
  ),
  http(
    3,
    'Customer.io Referral Event',
    {
      method: 'post',
      url: 'https://track.customer.io/api/v1/customers/{{2.referrer_email}}/events',
      headers: headers.customerIoTrack,
      data: `{
  "name": "Referral Converted",
  "data": {
    "referred_email": "{{2.referred_email}}",
    "commission": "{{2.commission_amount}}"
  }
}`,
    },
    -540,
    0,
  ),
  http(
    4,
    'Find Referrer in Notion',
    {
      method: 'post',
      url: 'https://api.notion.com/v1/databases/FN_CONFIG.NOTION_BUYERS_DATABASE_ID/query',
      headers: headers.notion,
      data: `{
  "filter": {
    "property": "Email",
    "email": {
      "equals": "{{2.referrer_email}}"
    }
  },
  "page_size": 1
}`,
    },
    -320,
    0,
  ),
  http(
    5,
    'Increment Referral Count',
    {
      method: 'patch',
      url: 'https://api.notion.com/v1/pages/{{4.results[1].id}}',
      headers: headers.notion,
      data: `{
  "properties": {
    "Referral Count": {
      "number": {{add(ifempty(4.results[1].properties.Referral Count.number; 0); 1)}}
    }
  }
}`,
    },
    -100,
    0,
  ),
  http(
    6,
    'Append Referral History Block',
    {
      method: 'patch',
      url: 'https://api.notion.com/v1/blocks/{{4.results[1].id}}/children',
      headers: headers.notion,
      data: `{
  "children": [
    {
      "object": "block",
      "type": "paragraph",
      "paragraph": {
        "rich_text": [
          {
            "type": "text",
            "text": {
              "content": "Referral converted: {{2.referred_email}} | commission {{2.commission_amount}}"
            }
          }
        ]
      }
    }
  ]
}`,
    },
    120,
    0,
  ),
  http(
    7,
    'Notify Affiliate Slack',
    {
      method: 'post',
      url: 'FN_CONFIG.SLACK_AFFILIATES_WEBHOOK_URL',
      headers: headers.slackJson,
      data: `{
  "text": ":tada: {{2.referrer_email}} earned a referral! Commission: {{2.commission_amount}}"
}`,
    },
    340,
    0,
  ),
]);

const scenario7 = blueprint('FN - Daily KPI Digest', [
  googleSheetsSearchRows(
    1,
    'Find Yesterday Sales',
    'Sales',
    'Date = {{formatDate(addDays(now; -1); "MM/DD/YYYY")}}',
    -920,
    -80,
  ),
  setVariables(
    2,
    'Compute Sales KPIs',
    [
      ['yesterday', '{{formatDate(addDays(now; -1); "YYYY-MM-DD")}}'],
      ['total_sales_count', '{{length(1.rows)}}'],
      ['total_revenue', '{{sum(map(1.rows; "Price"))}}'],
      ['top_source', 'CONFIGURE_IN_MAKE_AFTER_IMPORT'],
      ['new_countries', '{{join(distinct(map(1.rows; "Country")); ", ")}}'],
    ],
    -700,
    -80,
  ),
  googleSheetsSearchRows(
    3,
    'Find Yesterday Refunds',
    'Refunds',
    'Date = {{formatDate(addDays(now; -1); "MM/DD/YYYY")}}',
    -480,
    120,
  ),
  setVariables(
    4,
    'Compute Refund KPIs',
    [
      ['refund_count', '{{length(3.rows)}}'],
      ['refund_rate', '{{if(gt(2.total_sales_count; 0); round(mul(div(length(3.rows); 2.total_sales_count); 100); 2); 0)}}'],
    ],
    -260,
    120,
  ),
  http(
    5,
    'Notify Sales Slack',
    {
      method: 'post',
      url: slackWebhookUrl,
      headers: headers.slackJson,
      data: `{
  "text": ":bar_chart: *FoundersNest Daily Digest - {{2.yesterday}}*\\nSales: {{2.total_sales_count}} | Revenue: \${{2.total_revenue}}\\nRefunds: {{4.refund_count}} ({{4.refund_rate}}%)\\nTop source: {{2.top_source}} | New countries: {{2.new_countries}}"
}`,
    },
    -40,
    0,
  ),
]);

const errorSink = blueprint('FN - Error Sink', [
  webhook(1, 'Scenario Error Intake', '__SET_ERROR_SINK_WEBHOOK_AFTER_IMPORT__', -760, 0),
  googleSheetsAddRow(
    2,
    'Append Failed Sale',
    'Failed Sales',
    [
      '{{formatDate(now; "MM/DD/YYYY HH:mm")}}',
      '{{1.sale_id}}',
      '{{1.buyer_name}}',
      '{{1.buyer_email}}',
      '{{1.product_name}}',
      '{{1.purchase_price}}',
      '{{1.currency}}',
      '{{1.source}}',
      '{{1.affiliate_id}}',
      '{{1.country}}',
      '{{1.repeat_buyer}}',
      '{{1.error}}',
    ],
    -520,
    0,
  ),
  http(
    3,
    'Notify Alerts Slack',
    {
      method: 'post',
      url: 'FN_CONFIG.SLACK_ALERTS_WEBHOOK_URL',
      headers: headers.slackJson,
      data: `{
  "text": ":rotating_light: Make module failed\\nScenario: {{1.scenario_name}}\\nModule: {{1.module_name}}\\nError: {{1.error}}\\nPayload: {{1.payload_json}}"
}`,
    },
    -280,
    0,
  ),
]);

const blueprints = [
  ['fn-post-purchase-master-flow.blueprint.json', scenario1],
  ['fn-affiliate-commission-tracker.blueprint.json', scenario2],
  ['fn-refund-cancellation-handler.blueprint.json', scenario3],
  ['fn-weekly-grant-radar-newsletter-broadcast.blueprint.json', scenario4],
  ['fn-30-day-upsell-trigger.blueprint.json', scenario5],
  ['fn-referral-thank-you-flow.blueprint.json', scenario6],
  ['fn-daily-kpi-digest.blueprint.json', scenario7],
  ['fn-error-sink.blueprint.json', errorSink],
];

for (const [fileName, data] of blueprints) {
  writeFileSync(join(blueprintsDir, fileName), `${JSON.stringify(data, null, 2)}\n`);
}

const manifest = {
  generatedAt: new Date().toISOString(),
  blueprints: blueprints.map(([fileName, data]) => ({
    fileName,
    scenarioName: data.name,
  })),
  scenarioPlan: MAKE_SCENARIO_PLAN.map((scenario) => ({
    id: scenario.id,
    title: scenario.title,
    cadence: scenario.cadence,
    triggerEvents: scenario.triggerEvents,
    workflowIds: scenario.workflowIds,
  })),
  repoScheduledJobs: REPO_SCHEDULED_JOBS.map((job) => ({
    id: job.id,
    cron: job.cron,
    script: job.script,
    workflows: job.workflows,
  })),
};

writeFileSync(join(root, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
writeFileSync(
  join(root, 'scenario-plan.json'),
  `${JSON.stringify({ generatedAt: manifest.generatedAt, scenarios: MAKE_SCENARIO_PLAN }, null, 2)}\n`,
);
writeFileSync(
  join(root, 'workflow-catalog.json'),
  `${JSON.stringify({ generatedAt: manifest.generatedAt, workflows: CUSTOMERIO_WORKFLOW_CATALOG }, null, 2)}\n`,
);
