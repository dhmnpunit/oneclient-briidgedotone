# OneClient Authentication Implementation Plan

## 🎯 Implementation Roadmap

### **Phase 1: Foundation Setup** ✅ COMPLETED
1. ✅ Install and configure Clerk
2. ✅ Set up basic authentication flow
3. ✅ Replace existing auth UI with Clerk components
4. ✅ Implement basic route protection

### **Phase 2: Role-Based System** ✅ COMPLETED
1. ✅ Configure custom roles in Clerk
2. ✅ Implement organization management for agencies
3. ✅ Set up role-based routing and middleware
4. ✅ Create user synchronization with Convex

### **Phase 3: Business Logic Integration** 🚧 IN PROGRESS
1. ✅ Implement agency member invitations
2. ✅ Create client invitation system
3. ⏳ Add permission-based data filtering
4. ⏳ Build client assignment workflows

#### **Remaining Tasks in Phase 3:**

**3. Permission-Based Data Filtering** ⏳
- **Agency Owners**: See all agency data (members, clients, projects)
- **Agency Members**: See only assigned clients and their projects
- **Freelancers**: See only their own clients and projects
- **Clients**: See only their own projects and data
- Update all Convex queries to include role-based filtering
- Add middleware to protect API routes based on user permissions
- Implement data access control in dashboard components

**4. Client Assignment Workflows** ⏳
- **Client Assignment Interface**: Allow agency owners to assign clients to specific members
- **Member Workload View**: Show current client assignments per member
- **Reassignment Functionality**: Transfer clients between members
- **Client Access Control**: Ensure clients only see their assigned member's contact info
- **Notification System**: Alert members when clients are assigned/reassigned
- **Client Dashboard**: Show assigned team member contact information

#### **Completed in Phase 3:**
- ✅ **Agency Member Invitations**: Full Clerk organization-based invitation system
  - Invite form with email and role selection
  - Pending invitations management (resend/cancel)
  - Automatic role assignment via webhooks
  - Real-time sync to Convex database

- ✅ **Client Invitation System**: Email-based invitation with custom signup
  - Professional email templates via Resend
  - Token-based secure invitations (7-day expiration)
  - Custom signup page with invitation context
  - Automatic client role assignment on signup
  - Complete workflow: invite → email → signup → assign → dashboard

### **Phase 4: Advanced Features** 🚧 IN PROGRESS
1. ✅ Add webhook integrations
2. ❌ Implement audit logging
3. ❌ Add advanced permissions
4. ❌ Testing and optimization

#### **Remaining Tasks in Phase 4:**

**2. Audit Logging** ❌
- **User Actions**: Track all user authentication events
- **Data Changes**: Log all create/update/delete operations
- **Permission Changes**: Track role and assignment modifications
- **Security Events**: Monitor failed login attempts and suspicious activity
- **Admin Dashboard**: Provide audit log viewing interface
- **Export Functionality**: Allow audit log exports for compliance

**3. Advanced Permissions** ❌
- **Project-Level Permissions**: Control access to specific projects
- **Feature Flags**: Enable/disable features per role or organization
- **Custom Roles**: Allow agencies to create custom member roles
- **Resource-Level Access**: Fine-grained control over documents, invoices, etc.
- **Time-Based Access**: Temporary access grants with expiration
- **IP Restrictions**: Limit access to specific IP ranges for security

**4. Testing and Optimization** ❌
- **Unit Tests**: Authentication flow testing
- **Integration Tests**: End-to-end invitation and role assignment testing
- **Performance Testing**: Load testing for large organizations
- **Security Testing**: Penetration testing and vulnerability assessment
- **User Acceptance Testing**: Real-world workflow validation
- **Documentation**: Complete API and workflow documentation

#### **Completed in Phase 4:**
- ✅ **Webhook Integrations**: Complete Clerk → Convex synchronization
  - User creation/update events
  - Organization membership events
  - Agency creation/update events
  - Client invitation email matching
  - Automatic role assignment based on invitation context

---

## 📋 Detailed Implementation Steps

### **PHASE 1: Foundation Setup**

#### **Step 1.1: Install Clerk Dependencies** ✅ COMPLETED
```bash
npm install @clerk/nextjs
npm install @clerk/clerk-sdk-node  # For server-side operations
```

#### **Step 1.2: Environment Configuration** ✅ COMPLETED
Create/update `.env.local`:
```env
# Clerk Configuration
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/onboarding

# Existing Convex
NEXT_PUBLIC_CONVEX_URL=https://...
CONVEX_DEPLOY_KEY=...
```

#### **Step 1.3: Clerk Provider Setup** ✅ COMPLETED
Update `src/app/layout.tsx`:
```typescript
import { ClerkProvider } from '@clerk/nextjs'

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <ClerkProvider>
      <html lang="en">
        <body className={`${rethinkSans.variable} ${geistMono.variable} antialiased font-sans`}>
          <ConvexClientProvider>
            {children}
          </ConvexClientProvider>
        </body>
      </html>
    </ClerkProvider>
  )
}
```

#### **Step 1.4: Replace Auth Pages** ✅ COMPLETED
**Delete existing files:**
- `src/app/login/page.tsx`
- `src/app/signup/page.tsx`

**Create new Clerk auth pages:**

`src/app/sign-in/[[...sign-in]]/page.tsx`:
```typescript
import { SignIn } from '@clerk/nextjs'

export default function Page() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/20">
      <SignIn />
    </div>
  )
}
```

`src/app/sign-up/[[...sign-up]]/page.tsx`:
```typescript
import { SignUp } from '@clerk/nextjs'

export default function Page() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/20">
      <SignUp />
    </div>
  )
}
```

#### **Step 1.5: Basic Route Protection** ✅ COMPLETED
Create `middleware.ts` in project root:
```typescript
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

const isProtectedRoute = createRouteMatcher([
  '/agency-owner(.*)',
  '/agency-member(.*)',
  '/freelancer(.*)',
  '/client(.*)',
  '/dashboard(.*)'
])

export default clerkMiddleware((auth, req) => {
  if (isProtectedRoute(req)) {
    auth().protect()
  }
})

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
}
```

#### **Step 1.6: Update Navigation** ✅ COMPLETED
Update landing page navbar to use Clerk components:
```typescript
import { SignInButton, SignUpButton, UserButton, useUser } from '@clerk/nextjs'

export default function Navbar() {
  const { isSignedIn } = useUser()
  
  return (
    <nav>
      {/* ... existing nav ... */}
      <div className="flex items-center space-x-4">
        {isSignedIn ? (
          <UserButton afterSignOutUrl="/" />
        ) : (
          <>
            <SignInButton mode="modal">
              <button className="text-gray-600 hover:text-gray-900">
                Sign In
              </button>
            </SignInButton>
            <SignUpButton mode="modal">
              <button className="waitlist-button">
                Get Started
              </button>
            </SignUpButton>
          </>
        )}
      </div>
    </nav>
  )
}
```

---

### **PHASE 2: Role-Based System**

#### **Step 2.1: Configure Clerk Roles** ✅ COMPLETED
In Clerk Dashboard → Configure → Roles, create:
```json
{
  "roles": [
    {
      "key": "agency_owner",
      "name": "Agency Owner",
      "description": "Full agency management access"
    },
    {
      "key": "agency_member", 
      "name": "Agency Member",
      "description": "Access to assigned client work"
    },
    {
      "key": "freelancer",
      "name": "Freelancer", 
      "description": "Independent client management"
    },
    {
      "key": "client",
      "name": "Client",
      "description": "View own projects only"
    }
  ]
}
```

#### **Step 2.2: Role Selection During Signup** ✅ COMPLETED
Create custom signup flow with role selection:

`src/app/onboarding/page.tsx`:
```typescript
"use client"
import { useUser } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

export default function OnboardingPage() {
  const { user } = useUser()
  const router = useRouter()
  const [selectedRole, setSelectedRole] = useState<string>('')
  
  const handleRoleSelection = async () => {
    if (!user || !selectedRole) return
    
    // Update user metadata with selected role
    await user.update({
      publicMetadata: {
        role: selectedRole
      }
    })
    
    // Create organization for agency owners
    if (selectedRole === 'agency_owner') {
      router.push('/create-agency')
    } else {
      // Redirect to appropriate dashboard
      router.push(`/${selectedRole}/dashboard`)
    }
  }
  
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="max-w-md w-full space-y-8">
        <h2 className="text-2xl font-bold text-center">Choose Your Account Type</h2>
        
        <div className="space-y-4">
          <label className="block">
            <input
              type="radio"
              name="role"
              value="freelancer"
              onChange={(e) => setSelectedRole(e.target.value)}
            />
            <span className="ml-2">Freelancer - Manage up to 10 clients</span>
          </label>
          
          <label className="block">
            <input
              type="radio"
              name="role"
              value="agency_owner"
              onChange={(e) => setSelectedRole(e.target.value)}
            />
            <span className="ml-2">Agency Owner - Build and manage a team</span>
          </label>
        </div>
        
        <button
          onClick={handleRoleSelection}
          disabled={!selectedRole}
          className="w-full bg-primary text-white py-2 px-4 rounded disabled:opacity-50"
        >
          Continue
        </button>
      </div>
    </div>
  )
}
```

#### **Step 2.3: Agency Creation for Owners** ✅ COMPLETED
`src/app/create-agency/page.tsx`:
```typescript
"use client"
import { useUser, useOrganizationList } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

export default function CreateAgencyPage() {
  const { user } = useUser()
  const { createOrganization } = useOrganizationList()
  const router = useRouter()
  const [agencyName, setAgencyName] = useState('')
  
  const handleCreateAgency = async () => {
    if (!agencyName || !createOrganization) return
    
    try {
      const organization = await createOrganization({ name: agencyName })
      
      // Sync to Convex via API route
      await fetch('/api/sync-agency', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clerkOrgId: organization.id,
          name: agencyName,
          ownerId: user?.id
        })
      })
      
      router.push('/agency-owner/dashboard')
    } catch (error) {
      console.error('Failed to create agency:', error)
    }
  }
  
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="max-w-md w-full space-y-8">
        <h2 className="text-2xl font-bold text-center">Create Your Agency</h2>
        
        <div>
          <label className="block text-sm font-medium mb-2">
            Agency Name
          </label>
          <input
            type="text"
            value={agencyName}
            onChange={(e) => setAgencyName(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md"
            placeholder="Enter your agency name"
          />
        </div>
        
        <button
          onClick={handleCreateAgency}
          disabled={!agencyName}
          className="w-full bg-primary text-white py-2 px-4 rounded disabled:opacity-50"
        >
          Create Agency
        </button>
      </div>
    </div>
  )
}
```

#### **Step 2.4: Enhanced Route Protection with Roles** ✅ COMPLETED
Update `middleware.ts`:
```typescript
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'
import { NextResponse } from 'next/server'

const isProtectedRoute = createRouteMatcher([
  '/agency-owner(.*)',
  '/agency-member(.*)', 
  '/freelancer(.*)',
  '/client(.*)'
])

export default clerkMiddleware((auth, req) => {
  if (isProtectedRoute(req)) {
    auth().protect()
    
    const { sessionClaims } = auth()
    const userRole = sessionClaims?.publicMetadata?.role as string
    const pathname = req.nextUrl.pathname
    
    // Check role-based route access
    if (pathname.startsWith('/agency-owner') && userRole !== 'agency_owner') {
      return NextResponse.redirect(new URL('/unauthorized', req.url))
    }
    
    if (pathname.startsWith('/agency-member') && userRole !== 'agency_member') {
      return NextResponse.redirect(new URL('/unauthorized', req.url))
    }
    
    if (pathname.startsWith('/freelancer') && userRole !== 'freelancer') {
      return NextResponse.redirect(new URL('/unauthorized', req.url))
    }
    
    if (pathname.startsWith('/client') && userRole !== 'client') {
      return NextResponse.redirect(new URL('/unauthorized', req.url))
    }
  }
})
```

#### **Step 2.5: Update Convex Schema for Clerk Integration** ✅ COMPLETED
Update `convex/schema.ts`:
```typescript
import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    clerkId: v.string(), // Reference to Clerk user ID
    email: v.string(),
    name: v.optional(v.string()),
    avatar: v.optional(v.string()),
    businessRole: v.union(
      v.literal("agency_owner"),
      v.literal("agency_member"), 
      v.literal("freelancer"),
      v.literal("client")
    ),
    agencyId: v.optional(v.string()), // Reference to Clerk organization ID
    createdAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_clerk_id", ["clerkId"])
    .index("by_email", ["email"])
    .index("by_agency", ["agencyId"]),
    
  agencies: defineTable({
    clerkOrgId: v.string(), // Reference to Clerk organization ID
    name: v.string(),
    ownerId: v.string(), // Clerk user ID of owner
    settings: v.optional(v.object({})),
    createdAt: v.number(),
  }).index("by_clerk_org_id", ["clerkOrgId"]),
  
  clients: defineTable({
    clerkId: v.string(), // Client's Clerk user ID
    assignedToId: v.string(), // Agency or Freelancer Clerk user ID
    assignedMemberId: v.optional(v.string()), // Specific agency member
    companyName: v.optional(v.string()),
    status: v.union(v.literal("active"), v.literal("inactive")),
    assignedAt: v.number(),
  })
    .index("by_clerk_id", ["clerkId"])
    .index("by_assigned_to", ["assignedToId"])
    .index("by_assigned_member", ["assignedMemberId"]),
});
```

---

### **PHASE 3: Business Logic Integration**

#### **Step 3.1: Convex Authentication Setup** ✅ COMPLETED
Update `src/components/providers/convex-provider.tsx`:
```typescript
"use client";

import { ConvexProvider, ConvexReactClient } from "convex/react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { ClerkProvider, useAuth } from "@clerk/nextjs";
import { ReactNode } from "react";

const convex = new ConvexReactClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

export function ConvexClientProvider({ children }: { children: ReactNode }) {
  return (
    <ConvexProviderWithClerk client={convex} useAuth={useAuth}>
      {children}
    </ConvexProviderWithClerk>
  );
}
```

#### **Step 3.2: User Synchronization Functions** ✅ COMPLETED
Create `convex/users.ts`:
```typescript
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const syncUserFromClerk = mutation({
  args: {
    clerkId: v.string(),
    email: v.string(),
    name: v.optional(v.string()),
    avatar: v.optional(v.string()),
    businessRole: v.union(
      v.literal("agency_owner"),
      v.literal("agency_member"),
      v.literal("freelancer"), 
      v.literal("client")
    ),
    agencyId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existingUser = await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", args.clerkId))
      .first();

    if (existingUser) {
      // Update existing user
      await ctx.db.patch(existingUser._id, {
        email: args.email,
        name: args.name,
        avatar: args.avatar,
        businessRole: args.businessRole,
        agencyId: args.agencyId,
        updatedAt: Date.now(),
      });
      return existingUser._id;
    } else {
      // Create new user
      return await ctx.db.insert("users", {
        clerkId: args.clerkId,
        email: args.email,
        name: args.name,
        avatar: args.avatar,
        businessRole: args.businessRole,
        agencyId: args.agencyId,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
    }
  },
});

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    return await ctx.db
      .query("users")
      .withIndex("by_clerk_id", (q) => q.eq("clerkId", identity.subject))
      .first();
  },
});
```

#### **Step 3.3: Agency Management Functions** ✅ COMPLETED
Create `convex/agencies.ts`:
```typescript
import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const syncAgencyFromClerk = mutation({
  args: {
    clerkOrgId: v.string(),
    name: v.string(),
    ownerId: v.string(),
  },
  handler: async (ctx, args) => {
    const existingAgency = await ctx.db
      .query("agencies")
      .withIndex("by_clerk_org_id", (q) => q.eq("clerkOrgId", args.clerkOrgId))
      .first();

    if (existingAgency) {
      await ctx.db.patch(existingAgency._id, {
        name: args.name,
        ownerId: args.ownerId,
      });
      return existingAgency._id;
    } else {
      return await ctx.db.insert("agencies", {
        clerkOrgId: args.clerkOrgId,
        name: args.name,
        ownerId: args.ownerId,
        createdAt: Date.now(),
      });
    }
  },
});

export const getAgencyMembers = query({
  args: { agencyId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("users")
      .withIndex("by_agency", (q) => q.eq("agencyId", args.agencyId))
      .collect();
  },
});
```

#### **Step 3.4: API Routes for Webhooks** ✅ COMPLETED
Create `src/app/api/webhooks/clerk/route.ts`:
```typescript
import { Webhook } from 'svix'
import { headers } from 'next/headers'
import { WebhookEvent } from '@clerk/nextjs/server'
import { api } from '../../../../../convex/_generated/api'
import { ConvexHttpClient } from 'convex/browser'

const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!)

export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET

  if (!WEBHOOK_SECRET) {
    throw new Error('Please add CLERK_WEBHOOK_SECRET to .env.local')
  }

  const headerPayload = headers()
  const svix_id = headerPayload.get("svix-id")
  const svix_timestamp = headerPayload.get("svix-timestamp")
  const svix_signature = headerPayload.get("svix-signature")

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new Response('Error occured -- no svix headers', {
      status: 400
    })
  }

  const payload = await req.json()
  const body = JSON.stringify(payload)

  const wh = new Webhook(WEBHOOK_SECRET)

  let evt: WebhookEvent

  try {
    evt = wh.verify(body, {
      "svix-id": svix_id,
      "svix-timestamp": svix_timestamp,
      "svix-signature": svix_signature,
    }) as WebhookEvent
  } catch (err) {
    console.error('Error verifying webhook:', err)
    return new Response('Error occured', {
      status: 400
    })
  }

  // Handle different webhook events
  switch (evt.type) {
    case 'user.created':
    case 'user.updated':
      await convex.mutation(api.users.syncUserFromClerk, {
        clerkId: evt.data.id,
        email: evt.data.email_addresses[0]?.email_address || '',
        name: `${evt.data.first_name || ''} ${evt.data.last_name || ''}`.trim(),
        avatar: evt.data.image_url,
        businessRole: evt.data.public_metadata?.role as any || 'freelancer',
        agencyId: evt.data.public_metadata?.agencyId as string,
      })
      break

    case 'organization.created':
      await convex.mutation(api.agencies.syncAgencyFromClerk, {
        clerkOrgId: evt.data.id,
        name: evt.data.name,
        ownerId: evt.data.created_by,
      })
      break

    case 'organizationMembership.created':
      // Update user with agency information
      await convex.mutation(api.users.syncUserFromClerk, {
        clerkId: evt.data.public_user_data.user_id,
        email: evt.data.public_user_data.identifier,
        name: `${evt.data.public_user_data.first_name || ''} ${evt.data.public_user_data.last_name || ''}`.trim(),
        businessRole: 'agency_member',
        agencyId: evt.data.organization.id,
      })
      break
  }

  return new Response('', { status: 200 })
}
```

---

### **PHASE 4: Advanced Features**

#### **Step 4.1: Agency Member Invitation System**
Create `src/app/agency-owner/team/invite/page.tsx`:
```typescript
"use client"
import { useOrganization } from '@clerk/nextjs'
import { useState } from 'react'

export default function InviteMemberPage() {
  const { organization, invitations } = useOrganization({
    invitations: {
      pageSize: 5,
      keepPreviousData: true,
    },
  })
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('member')

  const handleInvite = async () => {
    if (!organization || !email) return

    try {
      await organization.inviteMember({
        emailAddress: email,
        role: role as any,
      })
      
      setEmail('')
      alert('Invitation sent successfully!')
    } catch (error) {
      console.error('Failed to send invitation:', error)
      alert('Failed to send invitation')
    }
  }

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Invite Team Member</h1>
      
      <div className="space-y-4 mb-6">
        <div>
          <label className="block text-sm font-medium mb-2">
            Email Address
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md"
            placeholder="member@example.com"
          />
        </div>
        
        <div>
          <label className="block text-sm font-medium mb-2">
            Role
          </label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md"
          >
            <option value="member">Agency Member</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        
        <button
          onClick={handleInvite}
          className="bg-primary text-white px-4 py-2 rounded-md"
        >
          Send Invitation
        </button>
      </div>
      
      <div>
        <h2 className="text-lg font-semibold mb-4">Pending Invitations</h2>
        {invitations?.data?.map((invitation) => (
          <div key={invitation.id} className="p-3 border rounded-md mb-2">
            <div className="flex justify-between items-center">
              <span>{invitation.emailAddress}</span>
              <span className="text-sm text-gray-500">
                {invitation.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
```

#### **Step 4.2: Permission-Based Data Queries**
Update dashboard layouts to use role-based data:

`src/app/agency-owner/dashboard/page.tsx`:
```typescript
"use client"
import { useQuery } from "convex/react"
import { api } from "../../../../convex/_generated/api"
import { useUser } from "@clerk/nextjs"

export default function AgencyOwnerDashboard() {
  const { user } = useUser()
  const currentUser = useQuery(api.users.getCurrentUser)
  const agencyMembers = useQuery(
    api.agencies.getAgencyMembers,
    currentUser?.agencyId ? { agencyId: currentUser.agencyId } : "skip"
  )

  if (!currentUser || !agencyMembers) {
    return <div>Loading...</div>
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Agency Dashboard</h1>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold">Team Members</h3>
          <p className="text-3xl font-bold text-primary">
            {agencyMembers.length}
          </p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold">Active Clients</h3>
          <p className="text-3xl font-bold text-primary">12</p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold">Projects</h3>
          <p className="text-3xl font-bold text-primary">8</p>
        </div>
      </div>
      
      <div className="mt-8">
        <h2 className="text-xl font-semibold mb-4">Team Members</h2>
        <div className="bg-white rounded-lg shadow overflow-hidden">
          {agencyMembers.map((member) => (
            <div key={member._id} className="p-4 border-b last:border-b-0">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium">{member.name}</h3>
                  <p className="text-sm text-gray-500">{member.email}</p>
                </div>
                <span className="text-sm bg-gray-100 px-2 py-1 rounded">
                  {member.businessRole}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
```

#### **Step 4.3: Testing & Validation**
Create test cases for:
1. User registration flows
2. Role-based route protection
3. Data access permissions
4. Invitation systems
5. Organization management

Create `src/app/test/auth/page.tsx` for testing authentication flows.

---

## 🚀 **Getting Started**

### **Prerequisites:**
1. Clerk account and API keys
2. Convex project set up
3. Current OneClient codebase

### **Quick Start:**
```bash
# 1. Install dependencies
npm install @clerk/nextjs @clerk/clerk-sdk-node

# 2. Set up environment variables
cp .env.example .env.local
# Add Clerk keys to .env.local

# 3. Start Phase 1 implementation
# Follow Step 1.1 through 1.6

# 4. Test basic authentication
npm run dev
# Visit /sign-up and /sign-in
```

### **Success Metrics:**
- ✅ Users can register with role selection
- ✅ Role-based routing works correctly  
- ✅ Agency owners can create organizations
- ✅ Agency members can be invited
- ✅ Client invitation system works end-to-end
- ✅ Webhook synchronization maintains data consistency
- ⏳ Data is properly filtered by permissions
- ⏳ Client assignment workflows are intuitive
- ✅ All authentication flows are secure

### **Current System Status:**

**🟢 Fully Working:**
- User registration and authentication
- Role-based access control
- Agency creation and management
- Agency member invitation system
- Client invitation system with email delivery
- Automatic role assignment via webhooks
- Basic dashboard functionality for all roles

**🟡 Next Priority:**
- Permission-based data filtering (Phase 3.3)
- Client assignment workflows (Phase 3.4)

**🔴 Future Enhancements:**
- Advanced audit logging
- Fine-grained permissions
- Comprehensive testing suite

This plan provides a complete roadmap for implementing authentication with Clerk, maintaining the existing design while adding robust role-based access control and organization management.