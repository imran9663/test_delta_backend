const { sendTemplateEmail } = require('../../../config/email');
const { formatDate } = require('../../utils/helpers');

/**
 * Send welcome email to new employee
 * @param {Object} employee - Employee data
 * @param {string} employee.firstName - First name
 * @param {string} employee.email - Email address
 * @param {string} employee.username - Username
 * @param {string} employee.tempPassword - Temporary password
 * @param {string} employee.department - Department
 * @param {string} employee.position - Job position
 * @param {string} employee.managerName - Manager name
 * @param {string} employee.managerEmail - Manager email
 * @param {string} employee.startDate - Start date
 * @param {string} changePasswordToken - Password reset token
 * @returns {Promise} Email send result
 */
async function sendEmployeeWelcomeEmail(employee, changePasswordToken) {
  try {
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';

    const variables = {
      firstName: employee.firstName,
      lastName: employee.lastName || '',
      email: employee.email,
      username: employee.username,
      tempPassword: employee.tempPassword,
      department: employee.department || 'test Department',
      position: employee.position || 'SALES Manager',
      managerName: employee.managerName || 'johnd',
      managerEmail: employee.managerEmail,
      startDate: formatDate(employee.startDate),
      orientationDate: formatDate(employee.orientationDate),
      orientationTime: employee.orientationTime,
      changePasswordUrl: `${baseUrl}/verify-email?token=${changePasswordToken}`,
      // Company info
      // companyName: process.env.COMPANY_NAME|| "TEST Company",
      // companyAddress: process.env.COMPANY_ADDRESS ,
      // companyPhone: process.env.COMPANY_PHONE,
      // companyEmail: process.env.COMPANY_EMAIL,
      // logoUrl: process.env.COMPANY_LOGO_URL,

      // // Contacts
      // hrEmail: process.env.HR_EMAIL,
      // supportEmail: process.env.SUPPORT_EMAIL,
      // websiteUrl: process.env.WEBSITE_URL,

      // // Social
      // facebookUrl: process.env.FACEBOOK_URL,
      // twitterUrl: process.env.TWITTER_URL,
      // linkedinUrl: process.env.LINKEDIN_URL,
      'companyName': 'Delta Industries Pvt. Ltd.',
      'companyAddress': '3rd Floor, Innov8 Tech Park, HSR Layout, Bengaluru, Karnataka - 560102',
      'companyPhone': '+91 98765 43210',
      'companyEmail': 'contact@deltaindustries.com',
      'logoUrl': 'https://horizons-cdn.hostinger.com/a0a96288-f70e-4c11-bb41-89b2a8692270/db49c48b14fa05ead5e0a53f9f44dc10.png',

      'hrEmail': 'hr@deltaindustries.com',
      'supportEmail': 'support@deltaindustries.com',
      'websiteUrl': 'https://www.deltaindustries.com',

      'facebookUrl': 'https://www.facebook.com/deltaindustries',
      'twitterUrl': 'https://twitter.com/deltaindustries',
      'linkedinUrl': 'https://www.linkedin.com/company/deltaindustries',

      // Legal
      year: new Date().getFullYear(),
      privacyPolicyUrl: `${baseUrl}/privacy`,
      termsUrl: `${baseUrl}/terms`
    };
    const result = await sendTemplateEmail(
      'welcome',
      employee.email,
      variables,
      {
        priority: 'normal',
        category: 'transactional'
      }
    );

    return result;
  } catch (error) {
    console.error('Error sending employee welcome email:', error);
    throw error;
  }
}
async function sendForgotEmail(employee, token) {
  try {
    const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const variables = {
      firstName: employee.firstName,
      email: employee.email,
      resetPasswordUrl: `${baseUrl}/verify-email?token=${token}`,
      requestTime: new Date().toISOString(),
      ipAddress: employee.ipAddress,
      expiryTime: employee.expiryTime,
      // Company info
      // companyName: process.env.COMPANY_NAME|| "TEST Company",
      // companyAddress: process.env.COMPANY_ADDRESS ,
      // companyPhone: process.env.COMPANY_PHONE,
      // companyEmail: process.env.COMPANY_EMAIL,
      // logoUrl: process.env.COMPANY_LOGO_URL,

      // // Contacts
      // hrEmail: process.env.HR_EMAIL,
      // supportEmail: process.env.SUPPORT_EMAIL,
      // websiteUrl: process.env.WEBSITE_URL,

      // // Social
      // facebookUrl: process.env.FACEBOOK_URL,
      // twitterUrl: process.env.TWITTER_URL,
      // linkedinUrl: process.env.LINKEDIN_URL,
      'companyName': 'Delta Industries Pvt. Ltd.',
      'companyAddress': '3rd Floor, Innov8 Tech Park, HSR Layout, Bengaluru, Karnataka - 560102',
      'companyPhone': '+91 98765 43210',
      'companyEmail': 'contact@deltaindustries.com',
      'logoUrl': 'https://horizons-cdn.hostinger.com/a0a96288-f70e-4c11-bb41-89b2a8692270/db49c48b14fa05ead5e0a53f9f44dc10.png',

      'hrEmail': 'hr@deltaindustries.com',
      'supportEmail': 'support@deltaindustries.com',
      'websiteUrl': 'https://www.deltaindustries.com',

      'facebookUrl': 'https://www.facebook.com/deltaindustries',
      'twitterUrl': 'https://twitter.com/deltaindustries',
      'linkedinUrl': 'https://www.linkedin.com/company/deltaindustries',

      // Legal
      year: new Date().getFullYear(),
      privacyPolicyUrl: `${baseUrl}/privacy`,
      termsUrl: `${baseUrl}/terms`
    };
    const result = await sendTemplateEmail(
      'passwordReset',
      employee.email,
      variables,
      {
        priority: 'normal',
        category: 'transactional'
      }
    );

    return result;
  } catch (error) {

  }
}
module.exports = {
  sendEmployeeWelcomeEmail, sendForgotEmail
};
