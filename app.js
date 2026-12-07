(function () {
    const config = window.SUPABASE_CONFIG || {};
    const isConfigured = Boolean(
        config.url &&
        config.anonKey &&
        !config.url.includes("YOUR_PROJECT_REF") &&
        !config.anonKey.includes("YOUR_SUPABASE_ANON_KEY")
    );
    const client = isConfigured && window.supabase
        ? window.supabase.createClient(config.url, config.anonKey)
        : null;
    const setupMessage = !isConfigured
        ? "Connect Supabase by adding your project URL and anon key in supabase-config.js."
        : "The Supabase client did not load. Check your internet connection and reload the page.";

    function showStatus(element, message, state) {
        if (!element) return;
        element.textContent = message;
        element.dataset.state = state || "";
    }

    function setBusy(form, busy, buttonText) {
        const button = form.querySelector("[type=submit]");
        if (!button) return;
        button.disabled = busy;
        if (buttonText) button.textContent = buttonText;
    }

    const contactForm = document.getElementById("contact-form");
    if (contactForm) {
        const status = document.getElementById("contact-status");
        contactForm.addEventListener("submit", async function (event) {
            event.preventDefault();
            if (!contactForm.reportValidity()) return;
            if (!client) {
                showStatus(status, setupMessage, "error");
                return;
            }

            const values = new FormData(contactForm);
            setBusy(contactForm, true, "Sending...");
            showStatus(status, "Sending your message...", "pending");

            let error;
            try {
                ({ error } = await client.from("contact_messages").insert({
                    name: String(values.get("name")).trim(),
                    email: String(values.get("email")).trim(),
                    phone: String(values.get("phone") || "").trim() || null,
                    subject: String(values.get("subject")).trim(),
                    message: String(values.get("message")).trim()
                }));
            } catch (requestError) {
                console.error("Contact message could not be saved:", requestError);
                setBusy(contactForm, false, "Send Message");
                showStatus(status, "We couldn't send your message. Please try again or call us directly.", "error");
                return;
            }

            setBusy(contactForm, false, "Send Message");
            if (error) {
                console.error("Contact message could not be saved:", error);
                showStatus(status, "We couldn't send your message. Please try again or call us directly.", "error");
                return;
            }

            contactForm.reset();
            showStatus(status, "Thanks, your message has been sent. Our team will be in touch.", "success");
        });
    }

    const signupForm = document.getElementById("account-form");
    if (signupForm) {
        const status = document.getElementById("account-status");
        const modeLink = document.getElementById("account-mode-link");
        const modePrompt = document.getElementById("account-mode-label");
        const title = document.getElementById("account-form-title");
        const submitButton = signupForm.querySelector("[type=submit]");
        const signUpFields = Array.from(signupForm.querySelectorAll("[data-signup-only]"));
        const signOutButton = document.getElementById("sign-out-button");
        let mode = "signup";

        function setMode(nextMode) {
            mode = nextMode;
            const signingUp = mode === "signup";
            signUpFields.forEach(function (field) {
                field.hidden = !signingUp;
                const input = field.querySelector("input, select");
                if (input) input.required = signingUp;
            });
            title.textContent = signingUp ? "Sign Up" : "Log In";
            submitButton.textContent = signingUp ? "Create Account" : "Log In";
            modePrompt.textContent = signingUp ? "Already have an account? " : "New to Property Dealing? ";
            modeLink.textContent = signingUp ? "Log In" : "Create an account";
            document.getElementById("page-heading").textContent = signingUp ? "Create Your Account" : "Welcome Back";
            showStatus(status, "", "");
        }

        modeLink.addEventListener("click", function (event) {
            event.preventDefault();
            setMode(mode === "signup" ? "login" : "signup");
        });

        signupForm.addEventListener("submit", async function (event) {
            event.preventDefault();
            if (!signupForm.reportValidity()) return;
            if (!client) {
                showStatus(status, setupMessage, "error");
                return;
            }

            const values = new FormData(signupForm);
            const email = String(values.get("email")).trim();
            const password = String(values.get("password"));
            setBusy(signupForm, true, mode === "signup" ? "Creating account..." : "Logging in...");
            showStatus(status, mode === "signup" ? "Creating your account..." : "Logging you in...", "pending");

            let result;
            try {
                if (mode === "signup") {
                    result = await client.auth.signUp({
                        email: email,
                        password: password,
                        options: {
                            emailRedirectTo: window.location.href.split("?")[0],
                            data: {
                                full_name: String(values.get("full_name")).trim(),
                                phone: String(values.get("phone")).trim(),
                                interest: String(values.get("interest"))
                            }
                        }
                    });
                } else {
                    result = await client.auth.signInWithPassword({ email: email, password: password });
                }
            } catch (requestError) {
                console.error("Account request failed:", requestError);
                setBusy(signupForm, false, mode === "signup" ? "Create Account" : "Log In");
                showStatus(status, "We couldn't complete that request. Check your connection and try again.", "error");
                return;
            }

            setBusy(signupForm, false, mode === "signup" ? "Create Account" : "Log In");
            if (result.error) {
                console.error("Account request failed:", result.error);
                showStatus(status, result.error.message || "We couldn't complete that request. Please try again.", "error");
                return;
            }

            if (mode === "signup" && !result.data.session) {
                setMode("login");
                showStatus(status, "Your account was created. Check your email to confirm it, then log in here.", "success");
                return;
            }

            showStatus(status, mode === "signup" ? "Your account is ready and you are logged in." : "You are logged in.", "success");
            signOutButton.hidden = false;
        });

        signOutButton.addEventListener("click", async function () {
            if (!client) return;
            const { error } = await client.auth.signOut();
            if (error) {
                showStatus(status, "We couldn't log you out. Please try again.", "error");
                return;
            }
            signOutButton.hidden = true;
            showStatus(status, "You are logged out.", "success");
        });

        if (client) {
            client.auth.getSession().then(function ({ data, error }) {
                if (error) return;
                if (data.session) {
                    signOutButton.hidden = false;
                    showStatus(status, "You are logged in as " + data.session.user.email + ".", "success");
                }
            });
            client.auth.onAuthStateChange(function (event, session) {
                if (event === "SIGNED_OUT") signOutButton.hidden = true;
                if (event === "SIGNED_IN" && session) signOutButton.hidden = false;
            });
        }
    }
})();
