import ResourceManager from '@/components/ResourceManager';
export const metadata = { title: 'Identity verification | SRIMS' };
export default function VerificationsPage() {
  return <ResourceManager type="verifications" title="Identity verification" description="Submit NID-based verification records for review. Administrators can approve or reject submitted references." createRoles={['LANDLORD','TENANT']} actionRoles={['ADMIN']} actionField={{name:'verification_status',noteName:'review_note',options:[{value:'VERIFIED',label:'Verified'},{value:'REJECTED',label:'Rejected'},{value:'PENDING',label:'Pending'}]}} columns={['verification_id','full_name','email','document_type','document_reference','verification_status','submitted_at','reviewer_name']} idKey="verification_id" fields={[
    {name:'document_type',label:'Document type',type:'select',defaultValue:'NID',options:[{value:'NID',label:'National ID (NID)'},{value:'PASSPORT',label:'Passport'},{value:'OTHER',label:'Other'}]},
    {name:'document_reference',label:'Masked document number / private reference',placeholder:'Enter masked ID or private reference',wide:true}
  ]} emptyText="No verification requests have been submitted."/>;
}
