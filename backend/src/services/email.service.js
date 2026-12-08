const { google } = require('googleapis');
const config = require('../config/config');

const oauth2Client = new google.auth.OAuth2(
    config.GOOGLE_CLIENT_ID,
    config.GOOGLE_CLIENT_SECRET
);

oauth2Client.setCredentials({
    refresh_token: config.GOOGLE_REFRESH_TOKEN,
});

const gmail = google.gmail({ version: 'v1', auth: oauth2Client });

// Function to send email
const sendEmail = async (to, subject, text, html) => {
    try {
        const boundary = `boundary_${Date.now()}_${Math.random().toString(36).slice(2)}`;
        const encodedSubject = `=?UTF-8?B?${Buffer.from(subject || '', 'utf8').toString('base64')}?=`;

        const rawEmail = [
            `From: "Interview AI Platform" <${config.GOOGLE_USER}>`,
            `To: ${to}`,
            `Subject: ${encodedSubject}`,
            'MIME-Version: 1.0',
            `Content-Type: multipart/alternative; boundary="${boundary}"`,
            '',
            `--${boundary}`,
            'Content-Type: text/plain; charset="UTF-8"',
            'Content-Transfer-Encoding: base64',
            '',
            Buffer.from(text || '', 'utf8').toString('base64'),
            '',
            `--${boundary}`,
            'Content-Type: text/html; charset="UTF-8"',
            'Content-Transfer-Encoding: base64',
            '',
            Buffer.from(html || '', 'utf8').toString('base64'),
            '',
            `--${boundary}--`,
        ].join('\r\n');

        const encodedMessage = Buffer.from(rawEmail, 'utf8').toString('base64url');

        const res = await gmail.users.messages.send({
            userId: 'me',
            requestBody: {
                raw: encodedMessage,
            },
        });

        console.log('Message sent: %s', res.data.id);
    } catch (error) {
        console.error('Error sending email:', error);
    }
};

module.exports = sendEmail;
