import ResourceManager from '@/components/ResourceManager';
export const metadata = { title: 'Utility bills | SRIMS' };
export default function UtilityBillsPage() {
  return <ResourceManager type="utility-bills" title="Utility bills" description="Track electricity, gas, water, internet, and other rental-related bills." createRoles={['LANDLORD']} columns={['bill_id','tenant_name','property_name','unit_number','bill_type','billing_month','amount','due_date','bill_status']} idKey="bill_id" actionRoles={['LANDLORD']} actionField={{name:'bill_status',options:[{value:'PAID',label:'Mark paid'},{value:'UNPAID',label:'Unpaid'},{value:'OVERDUE',label:'Overdue'}]}} fields={[
    {name:'tenancy_id',label:'Tenancy ID',type:'number',min:1},
    {name:'bill_type',label:'Bill type',type:'select',options:[{value:'ELECTRICITY',label:'Electricity'},{value:'GAS',label:'Gas'},{value:'WATER',label:'Water'},{value:'INTERNET',label:'Internet'},{value:'OTHER',label:'Other'}]},
    {name:'billing_month',label:'Billing month (use first day)',type:'date'},
    {name:'amount',label:'Amount (BDT)',type:'number',min:0,step:'0.01'},
    {name:'due_date',label:'Due date',type:'date'}
  ]} emptyText="Utility bills will appear here."/>;
}
