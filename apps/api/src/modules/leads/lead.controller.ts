import { Request, Response } from 'express';
import { LeadModel, WebsiteVisitorLeadModel } from './lead.model.js';
import { generateLeadId } from '../../shared/utils/bookingId.util.js';
import { sendSuccess, sendError } from '../../shared/utils/response.util.js';
import { sheetsService } from '../sheets/sheets.service.js';

export class LeadController {
  // Public: Submit Connect With Us Enquiry
  async createConnectLead(req: Request, res: Response): Promise<void> {
    try {
      const leadId = generateLeadId();
      const lead = await LeadModel.create({
        ...req.body,
        leadId,
        source: 'CONNECT_FORM',
      });

      // Background sheets sync
      setImmediate(async () => {
        try {
          await sheetsService.queueSyncJob({
            entityType: 'LEAD',
            entityId: lead.leadId,
            targetTab: 'Website Leads',
            payload: {
              leadId: lead.leadId,
              date: new Date().toLocaleDateString('en-IN'),
              name: lead.name,
              mobile: lead.mobile,
              type: lead.customerType,
              requirement: lead.shippingRequirement,
              preferredContact: lead.preferredContactMethod,
              source: lead.source,
            },
          });
        } catch (e) {
          console.error('[Bookify Leads] Sheets sync error:', e);
        }
      });

      sendSuccess(res, { leadId: lead.leadId }, 'Thank you for reaching out. We will connect with you shortly.', 201);
    } catch (err: any) {
      sendError(res, err.message || 'Failed to submit enquiry', 400);
    }
  }

  // Public: Submit Visitor Popup Lead
  async createVisitorPopupLead(req: Request, res: Response): Promise<void> {
    try {
      const visitorLead = await WebsiteVisitorLeadModel.create({
        name: req.body.name,
        mobile: req.body.mobile,
        customerType: req.body.customerType,
        shippingRequirement: req.body.shippingRequirement,
        contactConsent: req.body.contactConsent,
        pageVisited: req.body.pageVisited || '/',
      });

      // Also create a sales lead
      const leadId = generateLeadId();
      await LeadModel.create({
        leadId,
        name: visitorLead.name,
        mobile: visitorLead.mobile,
        customerType: visitorLead.customerType || 'INDIVIDUAL',
        shippingRequirement: visitorLead.shippingRequirement || 'Inquired via website popup',
        source: 'VISITOR_POPUP',
        contactConsent: true,
      });

      sendSuccess(res, { id: visitorLead._id }, 'Lead received with thanks', 201);
    } catch (err: any) {
      sendError(res, err.message || 'Failed to submit lead', 400);
    }
  }

  // Admin: Get all leads
  async getAllLeads(req: Request, res: Response): Promise<void> {
    try {
      const leads = await LeadModel.find().sort({ createdAt: -1 });
      sendSuccess(res, leads, 'Leads fetched');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to fetch leads', 500);
    }
  }
}

export const leadController = new LeadController();

