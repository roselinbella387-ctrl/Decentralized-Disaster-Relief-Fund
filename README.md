# 🌍 Decentralized Disaster Relief Fund

Welcome to a transparent and efficient way to manage disaster relief funds on the Stacks blockchain! This project enables direct aid distribution, verifiable allocation, and real-time impact tracking using Clarity smart contracts.

## ✨ Features

🔄 **Direct Fund Allocation**: Donors send funds to verified recipients or relief organizations.  
📊 **Impact Tracking Dashboard**: Real-time data on fund usage and aid impact.  
🔐 **Recipient Verification**: Ensures only eligible recipients receive aid.  
🛡️ **Immutable Records**: Tracks all transactions and allocations on-chain.  
⚖️ **Adaptive Fund Release**: Smart contracts release funds based on predefined conditions.  
🌐 **Decentralized Governance**: Community voting for fund allocation proposals.  
🚫 **Fraud Prevention**: Prevents duplicate claims and ensures transparency.

## 🛠 How It Works

**For Donors**  
- Deposit funds into the ReliefFund contract.  
- View real-time fund allocation and impact via the ImpactTracker contract.  
- Propose or vote on fund allocation strategies using the Governance contract.

**For Recipients**  
- Register as a verified recipient via the RecipientRegistry contract.  
- Submit aid requests through the AidRequest contract.  
- Receive funds directly once conditions are met (via FundDistributor).

**For Relief Organizations**  
- Verify recipient eligibility using VerifierRegistry.  
- Propose adaptive aid strategies based on ImpactTracker data.  
- Manage fund distribution transparently.

**For Verifiers**  
- Confirm recipient identities and needs via VerifierRegistry.  
- Audit fund usage through immutable records in ReliefFund.

## 📜 Smart Contracts (8 Total)

1. **ReliefFund**: Manages fund deposits and tracks total contributions.  
2. **RecipientRegistry**: Registers and verifies eligible recipients.  
3. **AidRequest**: Handles aid requests from recipients with status tracking.  
4. **FundDistributor**: Releases funds to verified recipients based on conditions.  
5. **ImpactTracker**: Records and exposes fund usage and impact metrics.  
6. **Governance**: Enables community proposals and voting for fund allocation.  
7. **VerifierRegistry**: Manages trusted verifiers for recipient validation.  
8. **Escrow**: Holds funds temporarily during verification or disputes.

### Usage
- **Donors**: Call `deposit` in ReliefFund to contribute STX tokens.  
- **Recipients**: Register via RecipientRegistry and submit aid requests using AidRequest.  
- **Verifiers**: Use VerifierRegistry to validate recipient identities.  
- **Everyone**: Monitor fund usage and impact via the ImpactTracker dashboard.

## 🧪 Example Workflow
1. A donor sends 100 STX to ReliefFund.  
2. A recipient registers with a verified identity and submits an aid request.  
3. A verifier confirms the recipient’s eligibility.  
4. FundDistributor releases 10 STX to the recipient based on predefined rules.  
5. ImpactTracker updates with metrics (e.g., "10 STX used for medical supplies").  
6. Donors view the dashboard to see real-time impact.

## 📈 Impact
- **Transparency**: All transactions are immutable and auditable.  
- **Efficiency**: Direct aid reduces overhead and delays.  
- **Adaptability**: Impact tracking enables data-driven allocation strategies.  
- **Trust**: Decentralized governance ensures fair fund distribution.

## 📝 License
MIT License