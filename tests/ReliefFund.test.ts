import { describe, it, expect, beforeEach } from "vitest";
import { stringUtf8CV, uintCV } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INVALID_AMOUNT = 101;
const ERR_FUND_NOT_FOUND = 102;
const ERR_AUTHORITY_NOT_VERIFIED = 104;
const ERR_INVALID_MIN_DEPOSIT = 105;
const ERR_INVALID_FUND_TYPE = 110;
const ERR_INVALID_INTEREST_RATE = 111;
const ERR_INVALID_LOCK_PERIOD = 112;
const ERR_INVALID_LOCATION = 113;
const ERR_INVALID_CURRENCY = 114;
const ERR_INVALID_STATUS = 115;
const ERR_INSUFFICIENT_BALANCE = 116;
const ERR_ALREADY_REGISTERED = 118;
const ERR_PROPOSAL_NOT_FOUND = 119;
const ERR_INVALID_PROPOSAL = 120;
const ERR_VOTE_ALREADY_CAST = 121;
const ERR_PROPOSAL_EXPIRED = 122;
const ERR_MAX_DONORS_EXCEEDED = 109;
const ERR_INVALID_UPDATE_PARAM = 108;

interface Fund {
  name: string;
  totalDeposits: bigint;
  timestamp: bigint;
  creator: string;
  fundType: string;
  interestRate: bigint;
  lockPeriod: bigint;
  location: string;
  currency: string;
  status: boolean;
}

interface Donor {
  amount: bigint;
  timestamp: bigint;
}

interface FundUpdate {
  updateName: string;
  updateTotalDeposits: bigint;
  updateTimestamp: bigint;
  updater: string;
}

interface AllocationProposal {
  fundId: bigint;
  amount: bigint;
  recipient: string;
  votesFor: bigint;
  votesAgainst: bigint;
  endTime: bigint;
  executed: boolean;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class ReliefFundMock {
  state: {
    nextFundId: bigint;
    maxDonors: bigint;
    minDeposit: bigint;
    authorityContract: string | null;
    totalFunds: bigint;
    funds: Map<bigint, Fund>;
    fundsByName: Map<string, bigint>;
    donors: Map<string, Donor>;
    fundUpdates: Map<bigint, FundUpdate>;
    allocationProposals: Map<bigint, AllocationProposal>;
    votes: Map<string, boolean>;
  } = {
    nextFundId: 0n,
    maxDonors: 1000n,
    minDeposit: 100n,
    authorityContract: null,
    totalFunds: 0n,
    funds: new Map(),
    fundsByName: new Map(),
    donors: new Map(),
    fundUpdates: new Map(),
    allocationProposals: new Map(),
    votes: new Map(),
  };
  blockHeight: bigint = 0n;
  caller: string = "ST1TEST";
  stxTransfers: Array<{ amount: bigint; from: string; to: string }> = [];
  asContractTransfers: Array<{ amount: bigint; from: string; to: string }> = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      nextFundId: 0n,
      maxDonors: 1000n,
      minDeposit: 100n,
      authorityContract: null,
      totalFunds: 0n,
      funds: new Map(),
      fundsByName: new Map(),
      donors: new Map(),
      fundUpdates: new Map(),
      allocationProposals: new Map(),
      votes: new Map(),
    };
    this.blockHeight = 0n;
    this.caller = "ST1TEST";
    this.stxTransfers = [];
    this.asContractTransfers = [];
  }

  setAuthorityContract(contractPrincipal: string): Result<boolean> {
    if (contractPrincipal === "SP000000000000000000002Q6VF78") {
      return { ok: false, value: false };
    }
    if (this.state.authorityContract !== null) {
      return { ok: false, value: false };
    }
    this.state.authorityContract = contractPrincipal;
    return { ok: true, value: true };
  }

  setMinDeposit(newMin: bigint): Result<boolean> {
    if (newMin <= 0n) return { ok: false, value: false };
    if (!this.state.authorityContract) return { ok: false, value: false };
    this.state.minDeposit = newMin;
    return { ok: true, value: true };
  }

  createFund(
    fundName: string,
    fundType: string,
    interestRate: bigint,
    lockPeriod: bigint,
    location: string,
    currency: string
  ): Result<bigint> {
    if (this.state.nextFundId >= this.state.maxDonors) return { ok: false, value: ERR_MAX_DONORS_EXCEEDED };
    if (!fundName || fundName.length > 100) return { ok: false, value: ERR_INVALID_UPDATE_PARAM };
    if (!["disaster", "relief", "emergency"].includes(fundType)) return { ok: false, value: ERR_INVALID_FUND_TYPE };
    if (interestRate > 10n) return { ok: false, value: ERR_INVALID_INTEREST_RATE };
    if (lockPeriod > 365n) return { ok: false, value: ERR_INVALID_LOCK_PERIOD };
    if (!location || location.length > 100) return { ok: false, value: ERR_INVALID_LOCATION };
    if (!["STX", "USD", "BTC"].includes(currency)) return { ok: false, value: ERR_INVALID_CURRENCY };
    if (this.state.fundsByName.has(fundName)) return { ok: false, value: ERR_ALREADY_REGISTERED };
    if (!this.state.authorityContract) return { ok: false, value: ERR_AUTHORITY_NOT_VERIFIED };

    const id = this.state.nextFundId;
    const fund: Fund = {
      name: fundName,
      totalDeposits: 0n,
      timestamp: this.blockHeight,
      creator: this.caller,
      fundType,
      interestRate,
      lockPeriod,
      location,
      currency,
      status: true,
    };
    this.state.funds.set(id, fund);
    this.state.fundsByName.set(fundName, id);
    this.state.nextFundId += 1n;
    return { ok: true, value: id };
  }

  deposit(fundId: bigint, amount: bigint): Result<boolean> {
    const fund = this.state.funds.get(fundId);
    if (!fund) return { ok: false, value: false };
    if (amount <= 0n) return { ok: false, value: false };
    if (amount < this.state.minDeposit) return { ok: false, value: false };
    if (!fund.status) return { ok: false, value: false };

    this.stxTransfers.push({ amount, from: this.caller, to: "contract" });

    fund.totalDeposits += amount;
    this.state.totalFunds += amount;
    const donorKey = `${fundId}-${this.caller}`;
    this.state.donors.set(donorKey, { amount, timestamp: this.blockHeight });
    return { ok: true, value: true };
  }

  updateFund(fundId: bigint, updateName: string): Result<boolean> {
    const fund = this.state.funds.get(fundId);
    if (!fund) return { ok: false, value: false };
    if (fund.creator !== this.caller) return { ok: false, value: false };
    if (!updateName || updateName.length > 100) return { ok: false, value: false };
    if (this.state.fundsByName.has(updateName) && this.state.fundsByName.get(updateName) !== fundId) {
      return { ok: false, value: false };
    }

    const updated: Fund = {
      ...fund,
      name: updateName,
      timestamp: this.blockHeight,
    };
    this.state.funds.set(fundId, updated);
    this.state.fundsByName.delete(fund.name);
    this.state.fundsByName.set(updateName, fundId);
    this.state.fundUpdates.set(fundId, {
      updateName,
      updateTotalDeposits: fund.totalDeposits,
      updateTimestamp: this.blockHeight,
      updater: this.caller,
    });
    return { ok: true, value: true };
  }

  createAllocationProposal(fundId: bigint, amount: bigint, recipient: string, duration: bigint): Result<bigint> {
    const fund = this.state.funds.get(fundId);
    if (!fund) return { ok: false, value: ERR_FUND_NOT_FOUND };
    if (fund.creator !== this.caller) return { ok: false, value: ERR_NOT_AUTHORIZED };
    if (amount <= 0n) return { ok: false, value: ERR_INVALID_AMOUNT };
    if (amount > fund.totalDeposits) return { ok: false, value: ERR_INSUFFICIENT_BALANCE };

    const proposalId = this.state.nextFundId;
    const proposal: AllocationProposal = {
      fundId,
      amount,
      recipient,
      votesFor: 0n,
      votesAgainst: 0n,
      endTime: this.blockHeight + duration,
      executed: false,
    };
    this.state.allocationProposals.set(proposalId, proposal);
    this.state.nextFundId += 1n;
    return { ok: true, value: proposalId };
  }

  voteOnProposal(proposalId: bigint, vote: boolean): Result<boolean> {
    const proposal = this.state.allocationProposals.get(proposalId);
    if (!proposal) return { ok: false, value: false };
    if (this.blockHeight >= proposal.endTime) return { ok: false, value: false };
    const voteKey = `${proposalId}-${this.caller}`;
    if (this.state.votes.has(voteKey)) return { ok: false, value: false };
    const donorKey = `${proposal.fundId}-${this.caller}`;
    if (!this.state.donors.has(donorKey)) return { ok: false, value: false };

    this.state.votes.set(voteKey, vote);
    if (vote) {
      proposal.votesFor += 1n;
    } else {
      proposal.votesAgainst += 1n;
    }
    return { ok: true, value: true };
  }

  executeProposal(proposalId: bigint): Result<boolean> {
    const proposal = this.state.allocationProposals.get(proposalId);
    if (!proposal) return { ok: false, value: false };
    if (this.blockHeight < proposal.endTime) return { ok: false, value: false };
    if (proposal.executed) return { ok: false, value: false };
    if (proposal.votesFor <= proposal.votesAgainst) return { ok: false, value: false };

    const fund = this.state.funds.get(proposal.fundId);
    if (!fund) return { ok: false, value: false };
    if (fund.totalDeposits < proposal.amount) return { ok: false, value: false };

    this.asContractTransfers.push({ amount: proposal.amount, from: "contract", to: proposal.recipient });

    fund.totalDeposits -= proposal.amount;
    this.state.totalFunds -= proposal.amount;
    proposal.executed = true;
    return { ok: true, value: true };
  }

  getFundCount(): Result<bigint> {
    return { ok: true, value: this.state.nextFundId };
  }

  checkFundExistence(name: string): Result<boolean> {
    return { ok: true, value: this.state.fundsByName.has(name) };
  }

  getTotalFunds(): Result<bigint> {
    return { ok: true, value: this.state.totalFunds };
  }
}

describe("ReliefFund", () => {
  let contract: ReliefFundMock;

  beforeEach(() => {
    contract = new ReliefFundMock();
    contract.reset();
  });

  it("creates a fund successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.createFund("DisasterFund", "disaster", 5n, 180n, "RegionX", "STX");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0n);
    const fund = contract.state.funds.get(0n);
    expect(fund?.name).toBe("DisasterFund");
    expect(fund?.fundType).toBe("disaster");
    expect(fund?.interestRate).toBe(5n);
    expect(fund?.lockPeriod).toBe(180n);
    expect(fund?.location).toBe("RegionX");
    expect(fund?.currency).toBe("STX");
  });

  it("rejects duplicate fund names", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.createFund("DisasterFund", "disaster", 5n, 180n, "RegionX", "STX");
    const result = contract.createFund("DisasterFund", "relief", 6n, 200n, "RegionY", "USD");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_ALREADY_REGISTERED);
  });

  it("rejects fund creation without authority", () => {
    const result = contract.createFund("NoAuthFund", "disaster", 5n, 180n, "RegionX", "STX");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_AUTHORITY_NOT_VERIFIED);
  });

  it("rejects invalid fund type", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.createFund("InvalidType", "invalid", 5n, 180n, "RegionX", "STX");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_FUND_TYPE);
  });

  it("makes a deposit successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.createFund("DepositFund", "disaster", 5n, 180n, "RegionX", "STX");
    const result = contract.deposit(0n, 200n);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const fund = contract.state.funds.get(0n);
    expect(fund?.totalDeposits).toBe(200n);
    expect(contract.state.totalFunds).toBe(200n);
    expect(contract.stxTransfers).toEqual([{ amount: 200n, from: "ST1TEST", to: "contract" }]);
  });

  it("updates a fund successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.createFund("OldFund", "disaster", 5n, 180n, "RegionX", "STX");
    const result = contract.updateFund(0n, "NewFund");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const fund = contract.state.funds.get(0n);
    expect(fund?.name).toBe("NewFund");
    const update = contract.state.fundUpdates.get(0n);
    expect(update?.updateName).toBe("NewFund");
    expect(update?.updater).toBe("ST1TEST");
  });

  it("rejects update by non-creator", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.createFund("TestFund", "disaster", 5n, 180n, "RegionX", "STX");
    contract.caller = "ST3FAKE";
    const result = contract.updateFund(0n, "NewFund");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("creates allocation proposal successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.createFund("ProposalFund", "disaster", 5n, 180n, "RegionX", "STX");
    contract.deposit(0n, 500n);
    const result = contract.createAllocationProposal(0n, 200n, "ST4RECIP", 100n);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(1n);
    const proposal = contract.state.allocationProposals.get(1n);
    expect(proposal?.amount).toBe(200n);
    expect(proposal?.recipient).toBe("ST4RECIP");
  });

  it("votes on proposal successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.createFund("VoteFund", "disaster", 5n, 180n, "RegionX", "STX");
    contract.deposit(0n, 500n);
    contract.createAllocationProposal(0n, 200n, "ST4RECIP", 100n);
    const result = contract.voteOnProposal(1n, true);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const proposal = contract.state.allocationProposals.get(1n);
    expect(proposal?.votesFor).toBe(1n);
  });

  it("executes proposal successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.createFund("ExecuteFund", "disaster", 5n, 180n, "RegionX", "STX");
    contract.deposit(0n, 500n);
    contract.createAllocationProposal(0n, 200n, "ST4RECIP", 100n);
    contract.voteOnProposal(1n, true);
    contract.blockHeight = 200n;
    const result = contract.executeProposal(1n);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const fund = contract.state.funds.get(0n);
    expect(fund?.totalDeposits).toBe(300n);
    expect(contract.state.totalFunds).toBe(300n);
    expect(contract.asContractTransfers).toEqual([{ amount: 200n, from: "contract", to: "ST4RECIP" }]);
  });

  it("returns correct fund count", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.createFund("Fund1", "disaster", 5n, 180n, "RegionX", "STX");
    contract.createFund("Fund2", "relief", 6n, 200n, "RegionY", "USD");
    const result = contract.getFundCount();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(2n);
  });

  it("checks fund existence correctly", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.createFund("TestFund", "disaster", 5n, 180n, "RegionX", "STX");
    const result = contract.checkFundExistence("TestFund");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const result2 = contract.checkFundExistence("NonExistent");
    expect(result2.ok).toBe(true);
    expect(result2.value).toBe(false);
  });

  it("returns total funds correctly", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.createFund("TotalFund", "disaster", 5n, 180n, "RegionX", "STX");
    contract.deposit(0n, 300n);
    const result = contract.getTotalFunds();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(300n);
  });

  it("parses fund parameters with Clarity types", () => {
    const name = stringUtf8CV("TestFund");
    const interestRate = uintCV(5);
    expect(name.value).toBe("TestFund");
    expect(interestRate.value).toEqual(BigInt(5));
  });

  it("rejects fund creation with empty name", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.createFund("", "disaster", 5n, 180n, "RegionX", "STX");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_UPDATE_PARAM);
  });

  it("rejects fund creation with max donors exceeded", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.state.maxDonors = 1n;
    contract.createFund("Fund1", "disaster", 5n, 180n, "RegionX", "STX");
    const result = contract.createFund("Fund2", "relief", 6n, 200n, "RegionY", "USD");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_MAX_DONORS_EXCEEDED);
  });

  it("sets authority contract successfully", () => {
    const result = contract.setAuthorityContract("ST2TEST");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.authorityContract).toBe("ST2TEST");
  });

  it("rejects invalid authority contract", () => {
    const result = contract.setAuthorityContract("SP000000000000000000002Q6VF78");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("sets min deposit successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.setMinDeposit(200n);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.minDeposit).toBe(200n);
  });
});