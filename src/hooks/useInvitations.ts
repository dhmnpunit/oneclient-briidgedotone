import { useState } from 'react';
import { useOrganization } from '@clerk/nextjs';

export interface InvitationFormData {
  name: string;
  email: string;
  message: string;
}

export interface InvitationErrors {
  name: string;
  email: string;
  message: string;
}

export const useInvitations = () => {
  const { organization, invitations } = useOrganization({
    invitations: {
      pageSize: 10,
      keepPreviousData: true,
    },
  });

  const [invitationForm, setInvitationForm] = useState<InvitationFormData>({
    name: "",
    email: "",
    message: ""
  });

  const [formErrors, setFormErrors] = useState<InvitationErrors>({
    name: "",
    email: "",
    message: ""
  });

  const [isInviting, setIsInviting] = useState(false);

  // Form validation
  const validateInvitationForm = (): boolean => {
    let valid = true;
    const errors: InvitationErrors = {
      name: "",
      email: "",
      message: ""
    };

    if (!invitationForm.name.trim()) {
      errors.name = "Name is required";
      valid = false;
    }

    if (!invitationForm.email.trim()) {
      errors.email = "Email is required";
      valid = false;
    } else if (!/^\S+@\S+\.\S+$/.test(invitationForm.email)) {
      errors.email = "Email is invalid";
      valid = false;
    }

    setFormErrors(errors);
    return valid;
  };

  // Handle form input changes
  const handleInvitationInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setInvitationForm({
      ...invitationForm,
      [name]: value
    });
  };

  // Send invitation
  const sendInvitation = async (): Promise<{ success: boolean; error?: string }> => {
    console.log("Send invitation debug:");
    console.log("Form validation result:", validateInvitationForm());
    console.log("Organization exists:", !!organization);
    console.log("Organization data:", organization);
    
    if (!validateInvitationForm() || !organization) {
      const errorMessage = !validateInvitationForm() 
        ? "Form validation failed" 
        : "No organization found";
      return { success: false, error: errorMessage };
    }

    setIsInviting(true);
    
    try {
      await organization.inviteMember({
        emailAddress: invitationForm.email,
        role: "org:agency_member",
      });
      
      // Reset form
      resetInvitationForm();
      
      return { success: true };
      
    } catch (error) {
      console.error("Failed to send invitation:", error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : "Failed to send invitation" 
      };
    } finally {
      setIsInviting(false);
    }
  };

  // Reset form
  const resetInvitationForm = () => {
    setInvitationForm({ name: "", email: "", message: "" });
    setFormErrors({ name: "", email: "", message: "" });
  };

  // Cancel invitation (if supported by Clerk)
  const cancelInvitation = async (invitationId: string): Promise<{ success: boolean; error?: string }> => {
    if (!organization) {
      return { success: false, error: "No organization found" };
    }

    try {
      // Note: This depends on Clerk's API - may need to be implemented
      // await organization.cancelInvitation(invitationId);
      return { success: true };
    } catch (error) {
      console.error("Failed to cancel invitation:", error);
      return { 
        success: false, 
        error: error instanceof Error ? error.message : "Failed to cancel invitation" 
      };
    }
  };

  return {
    // State
    invitationForm,
    formErrors,
    isInviting,
    pendingInvitations: invitations?.data || [],
    organization,
    
    // Actions
    handleInvitationInputChange,
    sendInvitation,
    resetInvitationForm,
    cancelInvitation,
    validateInvitationForm,
  };
};