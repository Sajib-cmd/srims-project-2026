import ResourceManager from '@/components/ResourceManager';
export const metadata = { title: 'Rental units | SRIMS' };
export default function UnitsPage() {
  return <ResourceManager type="units" title="Rental units" description="Manage apartments, flats, and rooms belonging to registered properties. Use the property ID from the Properties page." createRoles={['LANDLORD']} columns={['unit_id','property_name','unit_number','floor','area','monthly_rent','unit_status']} idKey="unit_id" fields={[
    {name:'property_id',label:'Property ID',type:'number',min:1,placeholder:'Property ID shown in Properties'},
    {name:'unit_number',label:'Unit / flat number',placeholder:'e.g. 4B'},
    {name:'floor',label:'Floor',placeholder:'e.g. 4th',optional:true},
    {name:'monthly_rent',label:'Monthly rent (BDT)',type:'number',min:0,step:'0.01'},
    {name:'bedrooms',label:'Bedrooms',type:'number',min:0,optional:true},
    {name:'bathrooms',label:'Bathrooms',type:'number',min:0,optional:true}
  ]} emptyText="Add units after registering a property."/>;
}
