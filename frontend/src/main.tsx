import { useState } from "preact/hooks";
import { render } from "preact";
import "./shared/theme.css";
import "./customer/customer.css";
import { loadCustomerAccount, saveCustomerAccount } from "./customer/store";
import { CustomerApp } from "./customer/customer-app";
import { CustomerLogin } from "./customer/customer-login";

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

const root = document.getElementById("app");

if (!root) {
  throw new Error("App root element not found");
}

render(<CustomerSite />, root);
