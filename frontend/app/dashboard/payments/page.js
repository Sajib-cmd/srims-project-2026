import ResourceManager from '@/components/ResourceManager';
export const metadata = { title: 'Rent payments | SRIMS' };
export default function PaymentsPage() {
  return <ResourceManager type="payments" title="Rent payments" description="Record monthly rent payments and review payment history by tenancy." createRoles={['LANDLORD']} columns={['payment_id','tenant_name','property_name','unit_number','payment_month','amount','payment_date','payment_method','payment_status']} idKey="payment_id" actionRoles={['LANDLORD']} actionField={{name:'payment_status',options:[{value:'PAID',label:'Mark paid'},{value:'PENDING',label:'Pending'},{value:'OVERDUE',label:'Overdue'},{value:'CANCELLED',label:'Cancelled'}]}} fields={[
    {name:'tenancy_id',label:'Tenancy ID',type:'number',min:1},
    {name:'payment_month',label:'Payment month (use first day)',type:'date'},
    {name:'amount',label:'Amount (BDT)',type:'number',min:0,step:'0.01'},
    {name:'payment_date',label:'Payment date',type:'date',optional:true},
    {name:'payment_method',label:'Payment method',type:'select',defaultValue:'CASH',options:[{value:'CASH',label:'Cash'},{value:'BANK',label:'Bank transfer'},{value:'MOBILE_FINANCIAL_SERVICE',label:'Mobile financial service'},{value:'OTHER',label:'Other'}]},
    {name:'transaction_reference',label:'Transaction reference',optional:true}
  ]} emptyText="Rent payment records will appear here."/>;
}
