import React from 'react';
import { Box, Typography, Paper, Divider, Container, Link } from '@mui/material';
import { useNavigate } from 'react-router-dom';

const TermsOfService: React.FC = () => {
  const navigate = useNavigate();
  
  return (
    <Container maxWidth="md" sx={{ pt: 4, pb: 8 }}>
      <Paper elevation={0} sx={{ p: 4, borderRadius: 2 }}>
        <Typography variant="h4" component="h1" gutterBottom>
          Terms of Service
        </Typography>
        
        <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 2 }}>
          Last updated: December 11, 2025
        </Typography>
        
        <Divider sx={{ my: 3 }} />
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          Please read these Terms of Service ("Terms", "Terms of Service") carefully before using the WordSmith application (the "Service") operated by WordSmith ("us", "we", or "our").
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          Your access to and use of the Service is conditioned on your acceptance of and compliance with these Terms. These Terms apply to all visitors, users and others who access or use the Service.
        </Typography>
        
        <Typography variant="body1" sx={{ fontWeight: 'bold', mb: 2 }}>
          By accessing or using the Service you agree to be bound by these Terms. If you disagree with any part of the terms then you may not access the Service.
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          1. Description of Service
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          WordSmith is a tabletop role-playing game (RPG) character management application that operates entirely within your web browser. The Service allows you to:
        </Typography>
        
        <Typography component="ul" sx={{ pl: 4 }}>
          <li>
            <Typography variant="body1">
              Create, manage, and store RPG character data in your personal Google Drive account
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              Create and manage Game Master content including campaigns, custom monsters, and NPCs
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              Create and join party groups by sharing Google Drive folder links with other users
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              Access rules, documentation, and game mechanics information
            </Typography>
          </li>
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          2. Google Drive Integration and Data Storage
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          The Service requires access to your Google Drive account to function. By using the Service, you acknowledge and agree that:
        </Typography>
        
        <Typography component="ul" sx={{ pl: 4 }}>
          <li>
            <Typography variant="body1">
              WordSmith requests the "drive" scope which grants read and write access to all files and folders in your Google Drive
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              All your character data, party information, and Game Master content is stored in your personal Google Drive account, not on our servers
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              We have zero server-side storage and cannot access your data when you are not actively using the application
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              You are solely responsible for maintaining backups of your data stored in Google Drive
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              You can revoke WordSmith's access to your Google Drive at any time through your Google Account settings
            </Typography>
          </li>
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          3. Party Sharing and Collaborative Features - Important Security Notice
        </Typography>
        
        <Typography variant="body1" sx={{ fontWeight: 'bold', color: 'warning.main', mb: 2 }}>
          WARNING: Party sharing features involve granting other users access to specific folders in your Google Drive. You must exercise caution when using these features.
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          When you create a party, the Service creates a shared folder in your Google Drive with write access for collaborators. When you join a party using a shared link, you grant the folder creator access to write data to your Google Drive. By using party sharing features, you acknowledge and agree that:
        </Typography>
        
        <Typography component="ul" sx={{ pl: 4 }}>
          <li>
            <Typography variant="body1">
              <strong>You are solely responsible</strong> for deciding who you share party links with and which party links you choose to access
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              <strong>Malicious actors may exploit party links</strong> to store unwanted, harmful, or illegal content in your Google Drive or to access data from shared folders
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              <strong>We are not responsible</strong> for any content that other users store in shared party folders or any data that other users access through party sharing
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              <strong>We cannot monitor or control</strong> what data is shared through party links or how users interact with shared folders
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              <strong>You should only share party links with trusted individuals</strong> and only access party links from sources you trust
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              <strong>You can revoke access</strong> to shared folders at any time through Google Drive's sharing settings
            </Typography>
          </li>
        </Typography>
        
        <Typography variant="body1" sx={{ mt: 2, fontStyle: 'italic', mb: 2 }}>
          Use party sharing features at your own risk. We strongly recommend only sharing party links through private, secure communication channels with people you know and trust.
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          4. User Responsibilities and Acceptable Use
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          You agree to use the Service only for lawful purposes and in accordance with these Terms. You agree not to:
        </Typography>
        
        <Typography component="ul" sx={{ pl: 4 }}>
          <li>
            <Typography variant="body1">
              Use the Service in any way that violates any applicable federal, state, local, or international law or regulation
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              Use the Service to transmit, or procure the sending of, any malicious code, viruses, or other harmful materials
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              Attempt to gain unauthorized access to, interfere with, damage, or disrupt any parts of the Service, the server on which the Service is stored, or any server, computer, or database connected to the Service
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              Use party sharing features to distribute illegal, harmful, threatening, abusive, harassing, defamatory, or otherwise objectionable content
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              Impersonate or attempt to impersonate the Service, a Service employee, another user, or any other person or entity
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              Use the Service to store or distribute content that infringes upon intellectual property rights, including but not limited to copyrighted materials you do not have permission to use
            </Typography>
          </li>
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          5. Intellectual Property and License
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          The Service and its original content (excluding content provided by users), features, and functionality are and will remain the property of WordSmith and its licensors. The Service is protected by copyright, trademark, and other laws of both the United States and foreign countries.
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          WordSmith is licensed under the terms specified in our <Link href="https://github.com/Kasirocswell/WordSmith/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">LICENSE file</Link>. You may use, modify, and distribute the Service's source code in accordance with the terms of that license.
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          User-generated content (including character data, custom monsters, campaigns, and other materials you create) remains your property. You retain all rights to your content stored in your Google Drive.
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          6. Disclaimer of Warranties
        </Typography>
        
        <Typography variant="body1" sx={{ fontWeight: 'bold', mb: 2 }}>
          THE SERVICE IS PROVIDED ON AN "AS IS" AND "AS AVAILABLE" BASIS WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED.
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          We do not warrant that:
        </Typography>
        
        <Typography component="ul" sx={{ pl: 4 }}>
          <li>
            <Typography variant="body1">
              The Service will function uninterrupted, secure, or available at any particular time or location
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              Any errors or defects will be corrected
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              The Service is free of viruses or other harmful components
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              The results of using the Service will meet your requirements
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              Any data stored through the Service will be secure or not lost or damaged
            </Typography>
          </li>
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          7. Limitation of Liability
        </Typography>
        
        <Typography variant="body1" sx={{ fontWeight: 'bold', mb: 2 }}>
          TO THE MAXIMUM EXTENT PERMITTED BY APPLICABLE LAW, IN NO EVENT SHALL WORDSMITH, ITS AFFILIATES, LICENSORS, SERVICE PROVIDERS, EMPLOYEES, AGENTS, OFFICERS, OR DIRECTORS BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING WITHOUT LIMITATION, LOSS OF PROFITS, DATA, USE, GOODWILL, OR OTHER INTANGIBLE LOSSES, RESULTING FROM:
        </Typography>
        
        <Typography component="ul" sx={{ pl: 4 }}>
          <li>
            <Typography variant="body1">
              Your access to or use of or inability to access or use the Service
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              Any conduct or content of any third party on or through the Service, including without limitation, any defamatory, offensive, or illegal conduct
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              Any content obtained from or through the Service, including through party sharing features
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              Unauthorized access to, use of, or alteration of your Google Drive data, whether through party sharing or otherwise
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              Any malicious content stored in your Google Drive by other users through party sharing features
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              Loss, corruption, or unauthorized access to your data stored in Google Drive
            </Typography>
          </li>
        </Typography>
        
        <Typography variant="body1" sx={{ mt: 2, mb: 2 }}>
          WHETHER BASED ON WARRANTY, CONTRACT, TORT (INCLUDING NEGLIGENCE), OR ANY OTHER LEGAL THEORY, WHETHER OR NOT WE HAVE BEEN INFORMED OF THE POSSIBILITY OF SUCH DAMAGE.
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          8. Indemnification
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          You agree to defend, indemnify, and hold harmless WordSmith and its licensors, employees, contractors, agents, officers, and directors from and against any and all claims, damages, obligations, losses, liabilities, costs, or debt, and expenses (including but not limited to attorney's fees) arising from:
        </Typography>
        
        <Typography component="ul" sx={{ pl: 4 }}>
          <li>
            <Typography variant="body1">
              Your use of and access to the Service
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              Your violation of any term of these Terms
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              Your violation of any third party right, including without limitation any copyright, property, or privacy right
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              Your use of party sharing features, including any claims arising from content you share or access through shared party links
            </Typography>
          </li>
          <li>
            <Typography variant="body1">
              Any claim that your content caused damage to a third party
            </Typography>
          </li>
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          9. Third-Party Services
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          The Service relies on Google Drive and Google's OAuth 2.0 authentication services. Your use of Google services is subject to Google's Terms of Service (<Link href="https://policies.google.com/terms" target="_blank" rel="noopener noreferrer">https://policies.google.com/terms</Link>) and Privacy Policy (<Link href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">https://policies.google.com/privacy</Link>).
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          We are not responsible for any issues, damages, or losses arising from your use of Google's services or any changes Google makes to their services that may affect the functionality of WordSmith.
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          10. Modifications to Service
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          We reserve the right to modify or discontinue, temporarily or permanently, the Service (or any part thereof) with or without notice at any time. You agree that we shall not be liable to you or to any third party for any modification, suspension, or discontinuance of the Service.
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          11. Changes to Terms
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          We reserve the right, at our sole discretion, to modify or replace these Terms at any time. If a revision is material, we will provide at least 30 days' notice prior to any new terms taking effect by updating the "Last updated" date at the top of this page.
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          By continuing to access or use our Service after those revisions become effective, you agree to be bound by the revised terms. If you do not agree to the new terms, you must stop using the Service.
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          12. Governing Law
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          These Terms shall be governed and construed in accordance with the laws of the United States, without regard to its conflict of law provisions.
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          Our failure to enforce any right or provision of these Terms will not be considered a waiver of those rights. If any provision of these Terms is held to be invalid or unenforceable by a court, the remaining provisions of these Terms will remain in effect.
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          13. Entire Agreement
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          These Terms constitute the entire agreement between you and WordSmith regarding the Service and supersede all prior agreements and understandings, whether written or oral, regarding the Service.
        </Typography>
        
        <Typography variant="h6" gutterBottom sx={{ mt: 4 }}>
          14. Contact Information
        </Typography>
        
        <Typography variant="body1" sx={{ mb: 2 }}>
          If you have any questions about these Terms, please contact by email: <Link href="mailto:wordsmithrpg@gmail.com" target="_blank" rel="noopener noreferrer">wordsmithrpg@gmail.com</Link>
        </Typography>
        
        <Divider sx={{ my: 4 }} />
        
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          By using WordSmith, you acknowledge that you have read, understood, and agree to be bound by these Terms of Service.
        </Typography>
        
        <Box sx={{ mt: 4, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
          <Link 
            component="button" 
            variant="body2" 
            onClick={() => navigate('/privacy')}
            sx={{ textDecoration: 'none' }}
          >
            View Privacy Policy
          </Link>
          <Link 
            component="button" 
            variant="body2" 
            onClick={() => navigate(-1)}
            sx={{ textDecoration: 'none' }}
          >
            Return to previous page
          </Link>
        </Box>
      </Paper>
    </Container>
  );
};

export default TermsOfService;
