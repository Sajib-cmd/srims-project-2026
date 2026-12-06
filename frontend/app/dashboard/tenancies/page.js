import ResourceManager from '@/components/ResourceManager';
export const metadata = { title: 'Tenancies | SRIMS' };
export default function TenanciesPage() {
  return <ResourceManager type="tenancies" title="Tenancy management" description="Create occupancy records and retain current and previous residential history." createRoles={['LANDLORD']} actionRoles={['LANDLORD','ADMIN']} actionField={{name:'tenancy_status',options:[{value:'ACTIVE',label:'Active'},{value:'COMPLETED',label:'Completed'},{value:'CANCELLED',label:'Cancelled'},{value:'PENDING',label:'Pending'}]}} columns={['tenancy_id','tenant_name','property_name','unit_number','start_date','end_date','tenancy_status']} idKey="tenancy_id" fields={[
    {name:'tenant_email',label:'Tenant account email',placeholder:'tenant@example.com'},
    {name:'unit_id',label:'Unit ID',type:'number',min:1,placeholder:'Unit ID shown in Units'},
    {name:'start_date',label:'Tenancy start date',type:'date'},
    {name:'end_date',label:'Tenancy end date',type:'date',optional:true}
  ]} emptyText="Tenancy records will appear here."/>;
}
