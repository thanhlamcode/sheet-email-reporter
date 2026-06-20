#!/usr/bin/env node
/**
 * Send HTML email via Gmail API, reusing the google-docs-mcp OAuth token.
 * Usage: node send-html-email.js <to> <subject> <html-body>
 * Or:    node send-html-email.js --file email.json
 */

import fs from 'fs';
import path from 'path';
import os from 'os';
import https from 'https';

const TOKEN_PATH = path.join(os.homedir(), '.config', 'google-docs-mcp', 'token.json');
const CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;

async function refreshAccessToken(refreshToken) {
  return new Promise((resolve, reject) => {
    const body = new URLSearchParams({
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }).toString();

    const req = https.request({
      hostname: 'oauth2.googleapis.com',
      path: '/token',
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'Content-Length': Buffer.byteLength(body) },
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(JSON.parse(data)));
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

function buildMimeHtml({ to, subject, htmlBody, cc, bcc }) {
  const toList = Array.isArray(to) ? to.join(', ') : to;
  const boundary = 'boundary_' + Date.now();
  const lines = [
    `To: ${toList}`,
    cc ? `Cc: ${Array.isArray(cc) ? cc.join(', ') : cc}` : null,
    bcc ? `Bcc: ${Array.isArray(bcc) ? bcc.join(', ') : bcc}` : null,
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    htmlBody,
    '',
    `--${boundary}--`,
  ].filter(l => l !== null);
  return Buffer.from(lines.join('\r\n'), 'utf-8').toString('base64url');
}

async function sendGmailHtml(accessToken, { to, subject, htmlBody, cc, bcc }) {
  const raw = buildMimeHtml({ to, subject, htmlBody, cc, bcc });
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({ raw });
    const req = https.request({
      hostname: 'gmail.googleapis.com',
      path: '/gmail/v1/users/me/messages/send',
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        const parsed = JSON.parse(data);
        if (res.statusCode >= 400) reject(new Error(JSON.stringify(parsed)));
        else resolve(parsed);
      });
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

async function main() {
  // Read token
  const token = JSON.parse(fs.readFileSync(TOKEN_PATH, 'utf8'));
  const refreshed = await refreshAccessToken(token.refresh_token);
  const accessToken = refreshed.access_token;

  // Read email params from stdin JSON or --file arg
  let email;
  const fileIdx = process.argv.indexOf('--file');
  if (fileIdx !== -1) {
    email = JSON.parse(fs.readFileSync(process.argv[fileIdx + 1], 'utf8'));
  } else {
    let raw = '';
    process.stdin.setEncoding('utf8');
    for await (const chunk of process.stdin) raw += chunk;
    email = JSON.parse(raw);
  }

  const result = await sendGmailHtml(accessToken, email);
  console.log(JSON.stringify({ success: true, id: result.id, threadId: result.threadId }));
}

main().catch(err => { console.error(err.message); process.exit(1); });
