import "./ProviderSelector.css";

export default function ProviderSelector({
    provider,
    setProvider,
}) {
    return (
        <div className="provider-wrapper">

            <button
                type="button"
                onClick={() => setProvider("local")}
                className={`provider-card ${
                   provider === "local" ? "active" : ""
                }`}
            >
                <div className="provider-icon">
                    🟢
                </div>

                <div className="provider-content">
                    <h4>Free</h4>

                    <p>
                        Unlimited • No Credits 
                    </p>
                </div>
            </button>

            <button
                type="button"
                onClick={() => setProvider("groq")}
                className={`provider-card ${
                    provider === "groq" ? "active" : ""
                }`}
            >
                <div className="provider-icon">
                    ⚡
                </div>

                <div className="provider-content">
                    <h4>Pro</h4>

                    <p>
                        Faster • Uses Credits
                    </p>
                </div>
            </button>

        </div>
    );
}