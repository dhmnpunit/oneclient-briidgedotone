# Invoice Management Workflow Diagrams

## Invoice Creation Workflow

```mermaid
flowchart TD
    Start([User Starts Invoice Creation]) --> CheckRole{Check User Role}
    
    %% Role-based routing
    CheckRole -->|Agency Owner| AO_Dashboard[Agency Owner Dashboard]
    CheckRole -->|Agency Member| AM_Dashboard[Agency Member Dashboard]
    CheckRole -->|Freelancer| FL_Dashboard[Freelancer Dashboard]
    
    %% Dashboard actions
    AO_Dashboard --> ClickNew[Click 'New Invoice']
    AM_Dashboard --> ClickNew
    FL_Dashboard --> ClickNew
    
    %% Invoice creation form
    ClickNew --> InvoiceForm[Invoice Creation Form]
    
    %% Form sections
    InvoiceForm --> SelectClient[Select Client]
    SelectClient --> SelectProject[Select Project<br/>Optional]
    SelectProject --> AddLineItems[Add Line Items]
    
    %% Line items management
    AddLineItems --> ItemDetails[Item Details:<br/>- Description<br/>- Quantity<br/>- Unit Price]
    ItemDetails --> MoreItems{Add More Items?}
    MoreItems -->|Yes| AddLineItems
    MoreItems -->|No| SetTerms[Set Invoice Terms]
    
    %% Invoice configuration
    SetTerms --> DueDate[Set Due Date]
    DueDate --> TaxSettings[Configure Tax<br/>Optional]
    TaxSettings --> AddNotes[Add Notes<br/>Optional]
    
    %% Final calculations and actions
    AddNotes --> CalcTotal[Calculate Total:<br/>Subtotal + Tax - Discount]
    CalcTotal --> SaveChoice{Save or Send?}
    
    %% Save as draft
    SaveChoice -->|Save as Draft| SaveDraft[Save Invoice as Draft]
    SaveDraft --> DraftSaved[Invoice Saved<br/>Status: Draft]
    DraftSaved --> End([End])
    
    %% Send immediately
    SaveChoice -->|Send Now| ValidateInvoice[Validate Invoice Data]
    ValidateInvoice --> ValidationOK{Validation Passed?}
    ValidationOK -->|No| ShowErrors[Show Validation Errors]
    ShowErrors --> InvoiceForm
    
    ValidationOK -->|Yes| GeneratePDF[Generate PDF Invoice]
    GeneratePDF --> SaveInvoice[Save Invoice to Database]
    SaveInvoice --> SendEmail[Send Email to Client]
    SendEmail --> UpdateStatus[Update Status to 'Sent']
    UpdateStatus --> InvoiceSent[Invoice Sent Successfully]
    InvoiceSent --> End
    
    %% Styling
    classDef userAction fill:#e1f5fe
    classDef systemProcess fill:#f3e5f5
    classDef decision fill:#fff3e0
    classDef endpoint fill:#e8f5e8
    
    class Start,ClickNew,SelectClient,SelectProject,AddLineItems,ItemDetails,SetTerms,DueDate,TaxSettings,AddNotes userAction
    class CheckRole,MoreItems,SaveChoice,ValidationOK decision
    class GeneratePDF,SaveInvoice,SendEmail,UpdateStatus,CalcTotal,ValidateInvoice systemProcess
    class End,DraftSaved,InvoiceSent endpoint
```

## Payment Processing Workflow

```mermaid
flowchart TD
    ClientLogin([Client Logs In]) --> ViewInvoices[View Invoice List]
    ViewInvoices --> FilterInvoices[Filter: Unpaid Invoices]
    FilterInvoices --> SelectInvoice[Select Invoice to Pay]
    
    SelectInvoice --> InvoiceDetail[View Invoice Details]
    InvoiceDetail --> PaymentOptions{Payment Options}
    
    %% Single invoice payment
    PaymentOptions -->|Pay This Invoice| SinglePay[Single Invoice Payment]
    
    %% Bulk payment
    PaymentOptions -->|Pay All Outstanding| BulkPay[Bulk Payment<br/>Multiple Invoices]
    
    %% Single payment flow
    SinglePay --> CreatePaymentIntent[Create Stripe Payment Intent]
    BulkPay --> CreateBulkIntent[Create Bulk Payment Intent]
    
    CreatePaymentIntent --> StripeCheckout[Redirect to Stripe Checkout]
    CreateBulkIntent --> StripeCheckout
    
    %% Payment processing
    StripeCheckout --> ClientPayment[Client Enters Payment Info]
    ClientPayment --> StripeProcessing[Stripe Processes Payment]
    
    StripeProcessing --> PaymentResult{Payment Result}
    
    %% Payment success flow
    PaymentResult -->|Success| StripeWebhook[Stripe Webhook Triggered]
    StripeWebhook --> RecordPayment[Record Payment in Database]
    RecordPayment --> UpdateInvoiceStatus[Update Invoice Status to 'Paid']
    UpdateInvoiceStatus --> SendConfirmation[Send Payment Confirmation Email]
    SendConfirmation --> GenerateReceipt[Generate Payment Receipt]
    GenerateReceipt --> NotifyCreator[Notify Invoice Creator]
    NotifyCreator --> PaymentComplete[Payment Complete]
    PaymentComplete --> End([End - Success])
    
    %% Payment failure flow
    PaymentResult -->|Failed| PaymentFailed[Payment Failed]
    PaymentFailed --> LogError[Log Payment Error]
    LogError --> NotifyClient[Notify Client of Failure]
    NotifyClient --> RetryOption{Retry Payment?}
    RetryOption -->|Yes| InvoiceDetail
    RetryOption -->|No| End2([End - Failed])
    
    %% Styling
    classDef clientAction fill:#e3f2fd
    classDef systemProcess fill:#f1f8e9
    classDef external fill:#fce4ec
    classDef decision fill:#fff8e1
    classDef success fill:#e8f5e8
    classDef error fill:#ffebee
    
    class ClientLogin,ViewInvoices,FilterInvoices,SelectInvoice,InvoiceDetail,ClientPayment clientAction
    class CreatePaymentIntent,CreateBulkIntent,RecordPayment,UpdateInvoiceStatus,SendConfirmation,GenerateReceipt,NotifyCreator,LogError,NotifyClient systemProcess
    class StripeCheckout,StripeProcessing,StripeWebhook external
    class PaymentOptions,PaymentResult,RetryOption decision
    class PaymentComplete,End success
    class PaymentFailed,End2 error
```

## Invoice Status Management Workflow

```mermaid
flowchart TD
    NewInvoice([New Invoice Created]) --> DraftStatus[Status: DRAFT]
    
    %% Draft status actions
    DraftStatus --> DraftActions{Available Actions}
    DraftActions -->|Edit| EditInvoice[Edit Invoice Details]
    DraftActions -->|Send| SendProcess[Send to Client Process]
    DraftActions -->|Delete| DeleteDraft[Delete Draft Invoice]
    
    %% Edit flow
    EditInvoice --> SaveChanges[Save Changes]
    SaveChanges --> DraftStatus
    
    %% Send process
    SendProcess --> ValidateComplete[Validate Invoice Complete]
    ValidateComplete --> ValidationCheck{Valid?}
    ValidationCheck -->|No| ShowValidationErrors[Show Validation Errors]
    ShowValidationErrors --> DraftStatus
    
    ValidationCheck -->|Yes| GenerateInvoicePDF[Generate Invoice PDF]
    GenerateInvoicePDF --> SendEmailNotification[Send Email to Client]
    SendEmailNotification --> SentStatus[Status: SENT]
    
    %% Sent status monitoring
    SentStatus --> DailyCheck[Daily Automated Check]
    DailyCheck --> CheckDueDate{Past Due Date?}
    CheckDueDate -->|No| SentStatus
    CheckDueDate -->|Yes| OverdueStatus[Status: OVERDUE]
    
    %% Overdue handling
    OverdueStatus --> SendReminder[Send Overdue Reminder]
    SendReminder --> ReminderSchedule[Schedule Next Reminder]
    ReminderSchedule --> OverdueStatus
    
    %% Payment received (from both Sent and Overdue)
    SentStatus --> PaymentReceived{Payment Received?}
    OverdueStatus --> PaymentReceived
    
    PaymentReceived -->|Yes| ProcessPayment[Process Payment]
    PaymentReceived -->|No| SentStatus
    
    ProcessPayment --> ValidatePayment[Validate Payment Amount]
    ValidatePayment --> PaymentValid{Payment Valid?}
    
    %% Full payment
    PaymentValid -->|Full Payment| PaidStatus[Status: PAID]
    PaidStatus --> GenerateReceipt[Generate Receipt]
    GenerateReceipt --> NotifyParties[Notify All Parties]
    NotifyParties --> InvoiceComplete([Invoice Complete])
    
    %% Partial payment
    PaymentValid -->|Partial Payment| RecordPartial[Record Partial Payment]
    RecordPartial --> UpdateBalance[Update Outstanding Balance]
    UpdateBalance --> SentStatus
    
    %% Cancellation (from any status)
    DraftStatus --> CancelOption{Cancel Invoice?}
    SentStatus --> CancelOption
    OverdueStatus --> CancelOption
    
    CancelOption -->|Yes| CanceledStatus[Status: CANCELED]
    CancelOption -->|No| SentStatus
    CanceledStatus --> NotifyCancellation[Notify Cancellation]
    NotifyCancellation --> InvoiceCanceled([Invoice Canceled])
    
    %% Delete draft
    DeleteDraft --> InvoiceDeleted([Invoice Deleted])
    
    %% Styling
    classDef status fill:#e1f5fe
    classDef action fill:#f3e5f5
    classDef decision fill:#fff3e0
    classDef automated fill:#e8f5e8
    classDef endpoint fill:#ffcdd2
    
    class DraftStatus,SentStatus,OverdueStatus,PaidStatus,CanceledStatus status
    class EditInvoice,SendProcess,GenerateInvoicePDF,SendEmailNotification,SendReminder,ProcessPayment,GenerateReceipt,NotifyParties,RecordPartial,UpdateBalance,NotifyCancellation action
    class DraftActions,ValidationCheck,CheckDueDate,PaymentReceived,PaymentValid,CancelOption decision
    class DailyCheck,ReminderSchedule automated
    class NewInvoice,InvoiceComplete,InvoiceCanceled,InvoiceDeleted endpoint
```

## Email Notification Workflow

```mermaid
flowchart TD
    %% Trigger Events
    InvoiceSent[Invoice Sent] --> EmailTrigger[Email Trigger]
    PaymentReceived[Payment Received] --> EmailTrigger
    InvoiceOverdue[Invoice Overdue] --> EmailTrigger
    PaymentFailed[Payment Failed] --> EmailTrigger
    
    %% Email processing
    EmailTrigger --> DetermineType{Determine Email Type}
    
    %% Invoice sent notification
    DetermineType -->|Invoice Sent| LoadInvoiceTemplate[Load Invoice Email Template]
    LoadInvoiceTemplate --> AttachPDF[Attach Invoice PDF]
    AttachPDF --> SendToClient[Send to Client]
    
    %% Payment confirmation
    DetermineType -->|Payment Received| LoadPaymentTemplate[Load Payment Confirmation Template]
    LoadPaymentTemplate --> GenerateReceiptPDF[Generate Receipt PDF]
    GenerateReceiptPDF --> SendToClientAndCreator[Send to Client & Creator]
    
    %% Overdue reminder
    DetermineType -->|Invoice Overdue| CheckReminderHistory[Check Reminder History]
    CheckReminderHistory --> ReminderCount{Reminder Count}
    ReminderCount -->|First Reminder| LoadReminderTemplate1[Load Gentle Reminder Template]
    ReminderCount -->|Second Reminder| LoadReminderTemplate2[Load Urgent Reminder Template]
    ReminderCount -->|Third+ Reminder| LoadReminderTemplate3[Load Final Notice Template]
    
    LoadReminderTemplate1 --> SendReminderToClient[Send Reminder to Client]
    LoadReminderTemplate2 --> SendReminderToClient
    LoadReminderTemplate3 --> SendReminderToClient
    
    %% Payment failed notification
    DetermineType -->|Payment Failed| LoadFailedTemplate[Load Payment Failed Template]
    LoadFailedTemplate --> SendFailureNotice[Send Failure Notice to Client]
    
    %% Email delivery
    SendToClient --> EmailQueue[Add to Email Queue]
    SendToClientAndCreator --> EmailQueue
    SendReminderToClient --> EmailQueue
    SendFailureNotice --> EmailQueue
    
    EmailQueue --> ProcessEmailQueue[Process Email Queue]
    ProcessEmailQueue --> ResendService[Resend Email Service]
    
    %% Delivery tracking
    ResendService --> DeliveryAttempt[Attempt Email Delivery]
    DeliveryAttempt --> DeliveryResult{Delivery Status}
    
    DeliveryResult -->|Success| LogSuccess[Log Successful Delivery]
    DeliveryResult -->|Failed| LogFailure[Log Delivery Failure]
    
    LogSuccess --> UpdateEmailStatus[Update Email Status: Delivered]
    LogFailure --> RetryLogic{Retry Attempt?}
    
    RetryLogic -->|Yes, Retry| ScheduleRetry[Schedule Retry]
    RetryLogic -->|No, Max Retries| MarkFailed[Mark Email as Failed]
    
    ScheduleRetry --> ProcessEmailQueue
    MarkFailed --> NotifyAdmin[Notify Admin of Email Failure]
    
    UpdateEmailStatus --> EmailComplete([Email Process Complete])
    NotifyAdmin --> EmailComplete
    
    %% Styling
    classDef trigger fill:#fff3e0
    classDef template fill:#e8eaf6
    classDef process fill:#e0f2f1
    classDef decision fill:#fce4ec
    classDef external fill:#f3e5f5
    classDef endpoint fill:#e8f5e8
    
    class InvoiceSent,PaymentReceived,InvoiceOverdue,PaymentFailed trigger
    class LoadInvoiceTemplate,LoadPaymentTemplate,LoadReminderTemplate1,LoadReminderTemplate2,LoadReminderTemplate3,LoadFailedTemplate template
    class AttachPDF,GenerateReceiptPDF,CheckReminderHistory,SendToClient,SendToClientAndCreator,SendReminderToClient,SendFailureNotice,ProcessEmailQueue,LogSuccess,LogFailure,UpdateEmailStatus,ScheduleRetry,MarkFailed,NotifyAdmin process
    class DetermineType,ReminderCount,DeliveryResult,RetryLogic decision
    class EmailQueue,ResendService,DeliveryAttempt external
    class EmailComplete endpoint
```

## User Role-Based Access Workflow

```mermaid
flowchart TD
    UserAccess([User Accesses Invoice System]) --> AuthCheck[Clerk Authentication Check]
    AuthCheck --> UserRole{Determine User Role}
    
    %% Agency Owner Flow
    UserRole -->|Agency Owner| AO_Permissions[Agency Owner Permissions]
    AO_Permissions --> AO_Actions[Available Actions:<br/>• View all agency invoices<br/>• Create invoices for any client<br/>• Edit any agency invoice<br/>• Send invoices<br/>• View financial reports]
    AO_Actions --> AO_Dashboard[Agency Owner Dashboard]
    
    %% Agency Member Flow
    UserRole -->|Agency Member| AM_Permissions[Agency Member Permissions]
    AM_Permissions --> AM_Actions[Available Actions:<br/>• View own created invoices<br/>• Create invoices for assigned clients<br/>• Edit own draft invoices<br/>• Send own invoices]
    AM_Actions --> AM_Dashboard[Agency Member Dashboard]
    
    %% Freelancer Flow
    UserRole -->|Freelancer| FL_Permissions[Freelancer Permissions]
    FL_Permissions --> FL_Actions[Available Actions:<br/>• View own invoices only<br/>• Create invoices for own clients<br/>• Full invoice management<br/>• Independent financial reports]
    FL_Actions --> FL_Dashboard[Freelancer Dashboard]
    
    %% Client Flow
    UserRole -->|Client| CL_Permissions[Client Permissions]
    CL_Permissions --> CL_Actions[Available Actions:<br/>• View own invoices only<br/>• Download invoice PDFs<br/>• Make payments<br/>• View payment history]
    CL_Actions --> CL_Dashboard[Client Dashboard]
    
    %% Data Access Validation
    AO_Dashboard --> DataAccess[Request Invoice Data]
    AM_Dashboard --> DataAccess
    FL_Dashboard --> DataAccess
    CL_Dashboard --> DataAccess
    
    DataAccess --> ValidateAccess[Validate Data Access Permissions]
    ValidateAccess --> DatabaseQuery[Execute Role-Based Database Query]
    
    %% Query execution based on role
    DatabaseQuery --> QueryType{Query Type by Role}
    
    QueryType -->|Agency Owner| AO_Query[Query: agencyId = user.agencyId]
    QueryType -->|Agency Member| AM_Query[Query: createdBy = user.id AND agencyId = user.agencyId]
    QueryType -->|Freelancer| FL_Query[Query: createdBy = user.id AND agencyId IS NULL]
    QueryType -->|Client| CL_Query[Query: clientId = user.id]
    
    AO_Query --> ReturnData[Return Filtered Invoice Data]
    AM_Query --> ReturnData
    FL_Query --> ReturnData
    CL_Query --> ReturnData
    
    ReturnData --> DisplayDashboard[Display Role-Appropriate Dashboard]
    DisplayDashboard --> End([User Interaction Complete])
    
    %% Styling
    classDef auth fill:#e3f2fd
    classDef role fill:#f1f8e9
    classDef permissions fill:#fff8e1
    classDef actions fill:#fce4ec
    classDef data fill:#f3e5f5
    classDef query fill:#e8f5e8
    
    class UserAccess,AuthCheck auth
    class UserRole,QueryType role
    class AO_Permissions,AM_Permissions,FL_Permissions,CL_Permissions permissions
    class AO_Actions,AM_Actions,FL_Actions,CL_Actions actions
    class DataAccess,ValidateAccess,DatabaseQuery,ReturnData,DisplayDashboard data
    class AO_Query,AM_Query,FL_Query,CL_Query query
```

## Invoice Lifecycle Monitoring Workflow

```mermaid
flowchart TD
    %% Automated monitoring system
    ScheduledJob([Daily Scheduled Job<br/>Runs at 00:00 UTC]) --> LoadActiveInvoices[Load All Active Invoices<br/>Status: SENT, OVERDUE]
    
    LoadActiveInvoices --> ProcessInvoices[Process Each Invoice]
    ProcessInvoices --> CheckInvoice[Check Individual Invoice]
    
    %% Invoice status evaluation
    CheckInvoice --> EvaluateStatus{Current Status}
    
    %% SENT invoice processing
    EvaluateStatus -->|SENT| CheckDueDate[Check Due Date vs Current Date]
    CheckDueDate --> PastDue{Past Due Date?}
    PastDue -->|No| NextInvoice[Continue to Next Invoice]
    PastDue -->|Yes| UpdateToOverdue[Update Status to OVERDUE]
    
    UpdateToOverdue --> TriggerOverdueNotification[Trigger Overdue Notification]
    TriggerOverdueNotification --> LogStatusChange[Log Status Change]
    LogStatusChange --> NextInvoice
    
    %% OVERDUE invoice processing
    EvaluateStatus -->|OVERDUE| CheckLastReminder[Check Last Reminder Date]
    CheckLastReminder --> ReminderDue{Reminder Due?}
    ReminderDue -->|No| NextInvoice
    ReminderDue -->|Yes| SendReminderEmail[Send Reminder Email]
    
    SendReminderEmail --> UpdateReminderDate[Update Last Reminder Date]
    UpdateReminderDate --> IncrementCount[Increment Reminder Count]
    IncrementCount --> CheckEscalation{Escalation Needed?}
    
    %% Escalation logic
    CheckEscalation -->|No| NextInvoice
    CheckEscalation -->|Yes| NotifyAdmin[Notify Admin/Manager]
    NotifyAdmin --> FlagForAction[Flag for Manual Action]
    FlagForAction --> NextInvoice
    
    %% Continue processing
    NextInvoice --> MoreInvoices{More Invoices?}
    MoreInvoices -->|Yes| CheckInvoice
    MoreInvoices -->|No| GenerateReport[Generate Daily Report]
    
    %% Daily reporting
    GenerateReport --> ReportMetrics[Calculate Metrics:<br/>• New overdue invoices<br/>• Reminders sent<br/>• Total outstanding amount<br/>• Aging analysis]
    
    ReportMetrics --> SendDashboardUpdate[Send Dashboard Updates]
    SendDashboardUpdate --> NotifyStakeholders[Notify Key Stakeholders]
    NotifyStakeholders --> JobComplete([Monitoring Job Complete])
    
    %% Real-time payment processing
    PaymentWebhook([Payment Webhook Received]) --> ValidateWebhook[Validate Webhook Signature]
    ValidateWebhook --> WebhookValid{Valid Webhook?}
    WebhookValid -->|No| LogInvalidWebhook[Log Invalid Webhook Attempt]
    WebhookValid -->|Yes| ProcessPayment[Process Payment Data]
    
    ProcessPayment --> FindInvoice[Find Invoice by Payment Reference]
    FindInvoice --> InvoiceFound{Invoice Found?}
    InvoiceFound -->|No| LogOrphanPayment[Log Orphan Payment]
    InvoiceFound -->|Yes| ValidateAmount[Validate Payment Amount]
    
    ValidateAmount --> AmountValid{Amount Valid?}
    AmountValid -->|No| LogAmountMismatch[Log Amount Mismatch]
    AmountValid -->|Yes| RecordPayment[Record Payment in Database]
    
    RecordPayment --> UpdateInvoiceStatus[Update Invoice Status to PAID]
    UpdateInvoiceStatus --> TriggerPaymentNotification[Trigger Payment Success Notification]
    TriggerPaymentNotification --> PaymentComplete([Payment Processing Complete])
    
    %% Error handling endpoints
    LogInvalidWebhook --> ErrorEnd([Error Logged])
    LogOrphanPayment --> ErrorEnd
    LogAmountMismatch --> ErrorEnd
    
    %% Styling
    classDef scheduled fill:#e8f5e8
    classDef processing fill:#e3f2fd
    classDef decision fill:#fff3e0
    classDef action fill:#f3e5f5
    classDef notification fill:#fce4ec
    classDef webhook fill:#f1f8e9
    classDef error fill:#ffebee
    classDef complete fill:#e0f2f1
    
    class ScheduledJob,PaymentWebhook scheduled
    class LoadActiveInvoices,ProcessInvoices,CheckInvoice,CheckDueDate,CheckLastReminder,ValidateWebhook,ProcessPayment,FindInvoice,ValidateAmount,RecordPayment processing
    class EvaluateStatus,PastDue,ReminderDue,CheckEscalation,MoreInvoices,WebhookValid,InvoiceFound,AmountValid decision
    class UpdateToOverdue,SendReminderEmail,UpdateReminderDate,IncrementCount,NotifyAdmin,FlagForAction,UpdateInvoiceStatus action
    class TriggerOverdueNotification,TriggerPaymentNotification,SendDashboardUpdate,NotifyStakeholders notification
    class PaymentWebhook webhook
    class LogInvalidWebhook,LogOrphanPayment,LogAmountMismatch,ErrorEnd error
    class JobComplete,PaymentComplete complete
```

These workflow diagrams provide comprehensive coverage of the invoice management system's core processes, from creation through payment completion, including automated monitoring and role-based access control.