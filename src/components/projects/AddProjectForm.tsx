"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Plus, X } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";

interface Client {
  id: string;
  name: string;
  type?: string;
}

interface NewProject {
  title: string;
  clientId: string;
  status: string;
  priority: string;
  dueDate: string;
  budget: string;
  description: string;
}

interface AddProjectFormProps {
  isOpen: boolean;
  onClose: () => void;
  newProject: NewProject;
  onInputChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onClientChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onPriorityChange: (value: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  clients: Client[];
  isSubmitting?: boolean;
  showBudgetField?: boolean; // Agency owners have budget, freelancers might not
}

export function AddProjectForm({
  isOpen,
  onClose,
  newProject,
  onInputChange,
  onClientChange,
  onStatusChange,
  onPriorityChange,
  onSubmit,
  clients,
  isSubmitting = false,
  showBudgetField = true
}: AddProjectFormProps) {
  const [showOptionalFields, setShowOptionalFields] = useState(false);

  const handleClose = () => {
    setShowOptionalFields(false);
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(e);
    setShowOptionalFields(false);
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Add Project Slide Panel */}
      <div 
        className={`fixed top-0 right-0 w-full md:w-[480px] h-full bg-white shadow-2xl transform transition-transform duration-300 ease-in-out z-50 flex flex-col ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Minimal Header */}
        <div className="px-6 py-5 border-b border-gray-100 flex justify-between items-center">
          <h3 className="text-base font-semibold text-gray-900">New Project</h3>
          <button 
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-500 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Clean Form */}
        <div className="flex-1 overflow-y-auto">
          <form id="newProjectForm" onSubmit={handleSubmit}>
            <div className="p-6 space-y-6">
              {/* Essential Fields Section */}
              <div className="space-y-4">
                {/* Project Title */}
                <div>
                  <label htmlFor="title" className="block text-xs font-medium text-gray-600 mb-1.5">
                    PROJECT TITLE
                  </label>
                  <Input
                    type="text"
                    id="title"
                    name="title"
                    value={newProject.title}
                    onChange={onInputChange}
                    placeholder="Enter project name"
                    className="w-full border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    required
                    autoFocus
                  />
                </div>

                {/* Client */}
                <div>
                  <label htmlFor="client" className="block text-xs font-medium text-gray-600 mb-1.5">
                    CLIENT
                  </label>
                  <Select value={newProject.clientId} onValueChange={onClientChange}>
                    <SelectTrigger className="w-full border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                      <SelectValue placeholder="Choose a client" />
                    </SelectTrigger>
                    <SelectContent>
                      {clients.map((client) => (
                        <SelectItem key={client.id} value={client.id}>
                          <div className="flex items-center">
                            <span>{client.name}</span>
                            {client.type === 'pending' && (
                              <span className="ml-2 text-xs text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded">Pending</span>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                      {clients.length === 0 && (
                        <SelectItem value="no-clients" disabled>
                          No clients available
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>

                {/* Due Date (Required) */}
                <div>
                  <label htmlFor="dueDate" className="block text-xs font-medium text-gray-600 mb-1.5">
                    DUE DATE
                  </label>
                  <Input
                    type="date"
                    id="dueDate"
                    name="dueDate"
                    value={newProject.dueDate}
                    onChange={onInputChange}
                    className="w-full border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    required
                  />
                </div>

                {/* Priority & Status (Side-by-side) */}
                <div className="grid grid-cols-2 gap-4">
                  {/* Priority */}
                  <div>
                    <label htmlFor="priority" className="block text-xs font-medium text-gray-600 mb-1.5">
                      PRIORITY
                    </label>
                    <Select value={newProject.priority} onValueChange={onPriorityChange}>
                      <SelectTrigger className="w-full border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                        <SelectValue placeholder="Set priority" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">
                          <div className="flex items-center">
                            <div className="w-2 h-2 rounded-full bg-gray-400 mr-2" />
                            Low
                          </div>
                        </SelectItem>
                        <SelectItem value="medium">
                          <div className="flex items-center">
                            <div className="w-2 h-2 rounded-full bg-blue-500 mr-2" />
                            Medium
                          </div>
                        </SelectItem>
                        <SelectItem value="high">
                          <div className="flex items-center">
                            <div className="w-2 h-2 rounded-full bg-orange-500 mr-2" />
                            High
                          </div>
                        </SelectItem>
                        <SelectItem value="urgent">
                          <div className="flex items-center">
                            <div className="w-2 h-2 rounded-full bg-red-500 mr-2" />
                            Urgent
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Status */}
                  <div>
                    <label htmlFor="status" className="block text-xs font-medium text-gray-600 mb-1.5">
                      STATUS
                    </label>
                    <Select value={newProject.status} onValueChange={onStatusChange}>
                      <SelectTrigger className="w-full border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500">
                        <SelectValue placeholder="Set status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="planned">
                          <div className="flex items-center">
                            <div className="w-2 h-2 rounded-full bg-gray-400 mr-2" />
                            Planned
                          </div>
                        </SelectItem>
                        <SelectItem value="in_progress">
                          <div className="flex items-center">
                            <div className="w-2 h-2 rounded-full bg-blue-500 mr-2" />
                            In Progress
                          </div>
                        </SelectItem>
                        <SelectItem value="on_hold">
                          <div className="flex items-center">
                            <div className="w-2 h-2 rounded-full bg-yellow-500 mr-2" />
                            On Hold
                          </div>
                        </SelectItem>
                        <SelectItem value="completed">
                          <div className="flex items-center">
                            <div className="w-2 h-2 rounded-full bg-green-500 mr-2" />
                            Completed
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </div>

              {/* Divider */}
              <div className="border-t border-gray-100 pt-4">
                {/* Optional Fields Toggle */}
                {!showOptionalFields && (
                  <button
                    type="button"
                    onClick={() => setShowOptionalFields(true)}
                    className="text-sm text-gray-500 hover:text-gray-700 transition-colors flex items-center"
                  >
                    <Plus className="h-3 w-3 mr-1" />
                    Add details
                  </button>
                )}

                {/* Optional Fields */}
                {showOptionalFields && (
                  <div className="space-y-4">
                    {/* Budget (Optional) - Only show if enabled */}
                    {showBudgetField && (
                      <div>
                        <label htmlFor="budget" className="block text-xs font-medium text-gray-600 mb-1.5">
                          BUDGET (OPTIONAL)
                        </label>
                        <div className="relative">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                          <Input
                            type="number"
                            id="budget"
                            name="budget"
                            value={newProject.budget}
                            onChange={onInputChange}
                            placeholder="0.00"
                            className="pl-8 w-full border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                            step="0.01"
                            min="0"
                          />
                        </div>
                      </div>
                    )}

                    {/* Description (Optional) */}
                    <div>
                      <label htmlFor="description" className="block text-xs font-medium text-gray-600 mb-1.5">
                        DESCRIPTION (OPTIONAL)
                      </label>
                      <textarea
                        id="description"
                        name="description"
                        value={newProject.description}
                        onChange={onInputChange}
                        placeholder="Describe the project scope, deliverables, and objectives..."
                        rows={3}
                        className="w-full px-3 py-2 border border-gray-200 rounded-md focus:border-blue-500 focus:ring-1 focus:ring-blue-500 resize-none text-sm"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowOptionalFields(false)}
                      className="text-xs text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      Hide details
                    </button>
                  </div>
                )}
              </div>
            </div>
          </form>
        </div>

        {/* Minimal Footer */}
        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/50 flex justify-end gap-3">
          <Button 
            variant="ghost" 
            onClick={handleClose}
            className="text-gray-600"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="newProjectForm"
            disabled={isSubmitting || !newProject.title.trim() || !newProject.clientId || !newProject.dueDate}
            className="bg-black hover:bg-gray-800 text-white"
          >
            {isSubmitting ? 'Creating...' : 'Create Project'}
          </Button>
        </div>
      </div>

      {/* Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black/10 z-40"
          onClick={handleClose}
        />
      )}
    </>
  );
}