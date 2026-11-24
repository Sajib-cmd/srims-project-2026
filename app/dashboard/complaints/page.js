import ResourceManager from '@/components/ResourceManager';
export const metadata = { title: 'Complaints | SRIMS' };
export default function ComplaintsPage() {
  return <ResourceManager type="complaints" title="Complaints" description="Tenants can submit rental-related issues. Administrators can review and update complaint status." createRoles={['TENANT']} actionRoles={['ADMIN']} actionField={{name:'complaint_status',noteName:'admin_note',options:[{value:'IN_REVIEW',label:'In review'},{value:'RESOLVED',label:'Resolved'},{value:'REJECTED',label:'Rejected'},{value:'SUBMITTED',label:'Submitted'}]}} columns={['complaint_id','tenant_name','property_name','unit_number','description','complaint_status','created_at']} idKey="complaint_id" fields={[
    {name:'tenancy_id',label:'Active tenancy ID',type:'number',min:1},
    {name:'description',label:'Complaint details',type:'textarea',wide:true,placeholder:'Describe the rental-related issue.'}
  ]} emptyText="No complaint records are available."/>;
}
