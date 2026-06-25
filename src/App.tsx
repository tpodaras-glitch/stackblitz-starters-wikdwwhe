import { useTransactions } from './supabaseClient';

export default function Dashboard() {
  const { transactions, loading } = useTransactions();

  if (loading) return <p>Loading your budget records...</p>;

  return (
    <div>
      <h1>My Expenses</h1>
      {transactions.map((t) => (
        <p key={t.id}>{t.description}: €{t.amount}</p>
      ))}
    </div>
  );
}