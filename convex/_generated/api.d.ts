/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";
import type * as agencies from "../agencies.js";
import type * as agencyBilling from "../agencyBilling.js";
import type * as agencyInvitations from "../agencyInvitations.js";
import type * as clientInvitations from "../clientInvitations.js";
import type * as clients from "../clients.js";
import type * as customAgencies from "../customAgencies.js";
import type * as dashboard from "../dashboard.js";
import type * as documents from "../documents.js";
import type * as documentsV2 from "../documentsV2.js";
import type * as dodoWebhooks from "../dodoWebhooks.js";
import type * as invoices from "../invoices.js";
import type * as lib_activityLogger from "../lib/activityLogger.js";
import type * as messages from "../messages.js";
import type * as projectAssignments from "../projectAssignments.js";
import type * as projects from "../projects.js";
import type * as subscriptions from "../subscriptions.js";
import type * as taskComments from "../taskComments.js";
import type * as taskSubtasks from "../taskSubtasks.js";
import type * as tasks from "../tasks.js";
import type * as testActivity from "../testActivity.js";
import type * as usageLimits from "../usageLimits.js";
import type * as userMetrics from "../userMetrics.js";
import type * as userSettings from "../userSettings.js";
import type * as users from "../users.js";

/**
 * A utility for referencing Convex functions in your app's API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
declare const fullApi: ApiFromModules<{
  agencies: typeof agencies;
  agencyBilling: typeof agencyBilling;
  agencyInvitations: typeof agencyInvitations;
  clientInvitations: typeof clientInvitations;
  clients: typeof clients;
  customAgencies: typeof customAgencies;
  dashboard: typeof dashboard;
  documents: typeof documents;
  documentsV2: typeof documentsV2;
  dodoWebhooks: typeof dodoWebhooks;
  invoices: typeof invoices;
  "lib/activityLogger": typeof lib_activityLogger;
  messages: typeof messages;
  projectAssignments: typeof projectAssignments;
  projects: typeof projects;
  subscriptions: typeof subscriptions;
  taskComments: typeof taskComments;
  taskSubtasks: typeof taskSubtasks;
  tasks: typeof tasks;
  testActivity: typeof testActivity;
  usageLimits: typeof usageLimits;
  userMetrics: typeof userMetrics;
  userSettings: typeof userSettings;
  users: typeof users;
}>;
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;
