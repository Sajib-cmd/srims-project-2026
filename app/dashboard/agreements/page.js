import ResourceManager from '@/components/ResourceManager';
export const metadata = { title: 'Rental agreements | SRIMS' };
export default function AgreementsPage() {
  return <ResourceManager type="agreements" title="Rental agreements" description="View rental agreement records linked to registered tenancy periods." columns={['agreement_id','agreement_number','tenant_name','property_name','unit_number','start_date','end_date','monthly_rent','agreement_status']} idKey="agreement_id" emptyText="Rental agreement records are created when a landlord creates a tenancy."/>;
}
