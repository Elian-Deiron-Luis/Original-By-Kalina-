import { useState } from 'preact/hooks';
import { render } from 'preact';
import '../shared/theme.css';
import './customer.css';
import { loadCustomerAccount, saveCustomerAccount } from '../shared/storage';
import { CustomerApp } from './customer-app';
import { CustomerLogin } from './customer-login';

function CustomerSite() {
  const [account, setAccount] = useState(() => loadCustomerAccount());

  if (!account) {
    return (
      <CustomerLogin
        onContinue={(email) => {
          saveCustomerAccount(email);
          setAccount(email);
        }}
      />
    );
  }

  return <CustomerApp email={account} />;
}

const root = document.getElementById('app');

if (!root) {
  throw new Error('App root element not found');
}

render(<CustomerSite />, root);
