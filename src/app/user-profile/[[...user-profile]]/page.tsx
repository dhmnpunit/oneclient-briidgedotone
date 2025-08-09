"use client";

import { UserProfile } from '@clerk/nextjs'

export default function UserProfilePage() {
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Account Security</h1>
              <p className="mt-1 text-sm text-gray-600">
                Manage your password, two-factor authentication, and security settings
              </p>
            </div>
            <button
              onClick={() => window.history.back()}
              className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              ← Back to Settings
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white shadow-sm rounded-lg">
          <UserProfile 
            path="/user-profile" 
            routing="path"
            appearance={{
              elements: {
                rootBox: "w-full",
                card: "shadow-none border-0 bg-white",
                navbar: "border-b border-gray-200",
                navbarMobileMenuButton: "text-gray-700",
                navbarButton: "text-gray-600 hover:text-gray-900 px-3 py-2 text-sm font-medium",
                navbarButtonActive: "text-blue-600 border-b-2 border-blue-600 px-3 py-2 text-sm font-medium",
                profileSectionPrimaryButton: "bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md",
                formButtonPrimary: "bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded-md",
                formFieldInput: "rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500",
                formFieldLabel: "text-sm font-medium text-gray-700",
                badge: "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium",
                profileSectionTitleText: "text-lg font-medium text-gray-900",
                profileSectionContent: "mt-6",
                accordionTriggerButton: "text-left font-medium text-gray-900 hover:text-gray-700 py-3",
                accordionContent: "pb-4",
                identityPreviewText: "text-sm text-gray-600",
                identityPreviewEditButton: "text-blue-600 hover:text-blue-500 text-sm font-medium ml-4",
                profilePage: "p-6",
                profileSection: "space-y-6",
                formFieldRow: "space-y-1",
                formField: "space-y-1",
                dividerRow: "border-t border-gray-200 my-6",
                alertText: "text-sm text-gray-600",
                formHeaderTitle: "text-lg font-medium text-gray-900 mb-1",
                formHeaderSubtitle: "text-sm text-gray-600 mb-6"
              },
              layout: {
                logoPlacement: 'none',
                showOptionalFields: true,
                socialButtonsVariant: 'blockButton',
                socialButtonsPlacement: 'bottom'
              }
            }}
          />
        </div>
      </div>
    </div>
  )
}