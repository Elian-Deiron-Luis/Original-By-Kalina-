import { useEffect, useState } from "preact/hooks";
import { render } from "preact";
import "./shared/theme.css";
import "./customer/customer.css";
import { loadCustomerAccount, saveCustomerAccount } from "./customer/store";
import { loadLang, saveLang, type Lang } from "./customer/i18n";
import { CustomerApp } from "./customer/customer-app";
import { CustomerLogin } from "./customer/customer-login";

function CustomerSite() {
  const [account, setAccount] = useState(() => loadCustomerAccount());
  const [lang, setLang] = useState<Lang>(() => loadLang());

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  function changeLang(next: Lang) {
    setLang(next);
    saveLang(next);
  }

  if (!account) {
    return (
      <CustomerLogin
        lang={lang}
        onLangChange={changeLang}
        onContinue={(email) => {
          saveCustomerAccount(email);
          setAccount(email);
        }}
      />
    );
  }

  return (
    <CustomerApp email={account} lang={lang} onLangChange={changeLang} />
  );
}

const root = document.getElementById("app");

if (!root) {
  throw new Error("App root element not found");
}

render(<CustomerSite />, root);
