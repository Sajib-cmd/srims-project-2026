import ResourceManager from '@/components/ResourceManager';
export const metadata = { title: 'Properties | SRIMS' };
export default function PropertiesPage() {
  return <ResourceManager type="properties" title="Properties" description="Register and track rental properties, property ownership, and verification status." createRoles={['LANDLORD']} columns={['property_id','property_name','area','city','property_type','verification_status','created_at']} idKey="property_id" actionField={{name:'verification_status', options:[{value:'VERIFIED',label:'Verify property'},{value:'REJECTED',label:'Reject property'},{value:'PENDING',label:'Set pending'}]}} actionRoles={['ADMIN']} fields={[
    {name:'property_name',label:'Property name',placeholder:'e.g. Green View Apartments'},
    {name:'property_type',label:'Property type',type:'select',options:[{value:'APARTMENT',label:'Apartment'},{value:'HOUSE',label:'House'},{value:'BUILDING',label:'Building'},{value:'ROOM',label:'Room'},{value:'OTHER',label:'Other'}]},
    {name:'property_address',label:'Full address',placeholder:'House, road and locality',wide:true},
    {name:'area',label:'Area / neighbourhood',placeholder:'e.g. GEC Circle'},
    {name:'city',label:'City',placeholder:'Chattogram',optional:true},
    {name:'description',label:'Description',type:'textarea',wide:true,optional:true}
  ]} emptyText="Registered properties will appear here."/>;
}
