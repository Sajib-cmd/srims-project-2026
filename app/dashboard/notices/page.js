import ResourceManager from '@/components/ResourceManager';
export const metadata = { title: 'Notices | SRIMS' };
export default function NoticesPage() {
  return <ResourceManager type="notices" title="Notices" description="Administrative announcements and rental-related notices for platform users." createRoles={['ADMIN']} columns={['notice_id','title','audience','admin_name','created_at','message']} idKey="notice_id" fields={[
    {name:'title',label:'Notice title'},
    {name:'audience',label:'Audience',type:'select',defaultValue:'ALL',options:[{value:'ALL',label:'All users'},{value:'LANDLORD',label:'Landlords'},{value:'TENANT',label:'Tenants'}]},
    {name:'message',label:'Notice message',type:'textarea',wide:true}
  ]} emptyText="Published notices will appear here."/>;
}
