import { useState } from 'react';
import { useUser } from '@clerk/nextjs';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';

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
  const { user } = useUser();
  
  // Get user's agency membership
  const userMembership = useQuery(
    api.customAgencies.getUserAgencyMembership,
    user?.id ? { userId: user.id } : "skip"
  );
  
  // Get pending invitations for the agency
  const pendingInvitations = useQuery(
    api.agencyInvitations.getPendingInvitations,
    userMembership?.agency?.id ? { agencyId: userMembership.agency.id } : "skip"
  );
  
  // Mutations
  const cancelInvitationMutation = useMutation(api.agencyInvitations.cancelInvitation);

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
    console.log("Agency exists:", !!userMembership?.agency);
    console.log("Agency data:", userMembership?.agency);
    
    if (!validateInvitationForm() || !userMembership?.agency?.id) {
      const errorMessage = !validateInvitationForm() 
        ? "Form validation failed" 
        : "No agency found";
      return { success: false, error: errorMessage };
    }

    // Check if user is agency owner
    if (userMembership.membership?.role !== "owner") {
      return { success: false, error: "Only agency owners can send invitations" };
    }

    setIsInviting(true);
    
    try {
      // Call API route which creates invitation AND sends email
      const response = await fetch('/api/invitations/team/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: invitationForm.email,
          name: invitationForm.name,
          personalMessage: invitationForm.message,
        }),
      });

      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Failed to send invitation');
      }
      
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

  // Cancel invitation
  const cancelInvitation = async (invitationId: string): Promise<{ success: boolean; error?: string }> => {
    if (!userMembership?.agency) {
      return { success: false, error: "No agency found" };
    }

    try {
      await cancelInvitationMutation({ 
        invitationId: invitationId as any // Convex ID type
      });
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
    pendingInvitations: pendingInvitations || [],
    organization: userMembership?.agency, // For backward compatibility with UI
    
    // Actions
    handleInvitationInputChange,
    sendInvitation,
    resetInvitationForm,
    cancelInvitation,
    validateInvitationForm,
  };
};