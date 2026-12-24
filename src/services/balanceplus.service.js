const axios = require("axios");
const config = require("../config");

const TIMEOUT = 10000;
const http = axios.create({ baseURL: config.apiUrl, timeout: TIMEOUT });

// Some endpoints may need a login. It is used only when the API answers 401 and
// credentials are set in .env.
let accessToken = null;

const login = async () => {
  const { data } = await axios.post(
    `${config.apiUrl}/auth/login`,
    { email: config.apiEmail, password: config.apiPassword },
    { timeout: TIMEOUT },
  );
  if (!data?.accessToken) throw new Error("Login returned no access token");
  accessToken = data.accessToken;
};

http.interceptors.request.use((request) => {
  if (accessToken) request.headers.Authorization = `Bearer ${accessToken}`;
  return request;
});

http.interceptors.response.use(undefined, async (error) => {
  const request = error.config;
  const canLogin = config.apiEmail && config.apiPassword;
  if (error.response?.status !== 401 || !canLogin || request.retried) {
    throw error;
  }
  request.retried = true;
  await login();
  return http(request);
});

const expectArray = (data, what) => {
  if (!Array.isArray(data)) throw new Error(`Unexpected ${what} response`);
  return data;
};

// Batches and plans change rarely
const cached = (load, ms = 5 * 60 * 1000) => {
  let cache = { at: 0, data: null };
  return async () => {
    if (!cache.data || Date.now() - cache.at >= ms) {
      cache = { data: await load(), at: Date.now() };
    }
    return cache.data;
  };
};

// CheckNumber. Returns null only when the API says the number is unknown;
// any other failure throws, so an outage never turns a member into a new lead.
exports.getCustomerByPhone = async (phone) => {
  try {
    const { data } = await http.get(
      `/customerPhone/${encodeURIComponent(phone)}`,
    );
    if (!data?._id) throw new Error("Unexpected customer response");
    return data;
  } catch (error) {
    if (
      error.response?.status === 404 &&
      error.response.data?.message === "Customer not found"
    ) {
      return null;
    }
    throw error;
  }
};

// CreateLead
exports.registerCustomer = async ({ name, whatsappNumber }) => {
  const { data } = await http.post("/customer/register", {
    name,
    whatsappNumber,
  });
  return data;
};

// Saves a member's preferred batch on the customer (paid members; the trial
// enrol call refuses them).
exports.setBatch = async (customerId, batchId) => {
  const { data } = await http.patch(
    `/customers/${encodeURIComponent(customerId)}`,
    { batchId },
  );
  return data;
};

// EnrollBatch - starts the free trial. `startDate` is YYYY-MM-DD.
exports.enrollTrial = async (customerId, { batchId, startDate }) => {
  const { data } = await http.post(
    `/trials/${encodeURIComponent(customerId)}/enroll`,
    { batchId, startDate },
  );
  return data;
};

// BatchList. Active batches only, earliest first.
exports.getBatches = cached(async () => {
  const { data } = await http.get("/batches");
  return expectArray(data, "batch list")
    .filter((batch) => batch.status === "ACTIVE")
    .sort((a, b) => a.time.localeCompare(b.time));
});

// DailyPost - the poster for a weekday ("Monday"), or null
exports.getDailyPost = async (day) => {
  const { data } = await http.get("/daily-post", { params: { day } });
  const [post] = expectArray(data, "daily post")
    .filter((item) => item.active && item.day === day)
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  return post || null;
};

// ClassLinks. `type` is TRIAL or PAID.
exports.getClassLinks = async (type) => {
  const { data } = await http.get("/class-links", { params: { type } });
  return expectArray(data, "class link");
};

// MarkAttendance. The API keeps one record per customer, batch and date.
exports.markAttendance = async ({ customerId, batchId, classDate }) => {
  const { data } = await http.post("/attendance", {
    customerId,
    batchId,
    classDate,
    status: "ATTENDED",
  });
  if (!data?.acknowledged && data?.success === false) {
    throw new Error(data.message || "Attendance was not saved");
  }
  return data;
};

// PaymentStatus. Newest first, and only this customer's records.
exports.getPayments = async (customerId) => {
  const { data } = await http.get("/payments", { params: { customerId } });
  return expectArray(data, "payment list")
    .filter((p) => (p.customerId?._id || p.customerId) === customerId)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
};

// CreateTicket. The API allows one open ticket per customer and returns it as
// `existingTicket` when there already is one.
exports.createTicket = async ({ customerId, category, description }) => {
  let data;
  try {
    ({ data } = await http.post("/support", {
      customerId,
      category,
      description,
    }));
  } catch (error) {
    if (!error.response?.data?.existingTicket) throw error;
    data = error.response.data;
  }

  if (data?.existingTicket) {
    return { ticket: data.existingTicket, isExisting: true };
  }
  const ticket = data?.ticket || data?.data || data;
  if (data?.success === false || !ticket?.ticketId) {
    throw new Error(data?.message || "Unexpected create ticket response");
  }
  return { ticket, isExisting: false };
};

// CheckTicketStatus. `customerId` is the customer's `_id`.
exports.getCustomerTickets = async (customerId, { includeClosed } = {}) => {
  const { data } = await http.get(
    `/support/customer/${encodeURIComponent(customerId)}`,
    { params: includeClosed ? { includeClosed: true } : undefined },
  );
  return expectArray(data, "ticket list");
};

// closeTicket. `ticketObjectId` is the ticket's `_id`, not its BP-T- number.
exports.closeTicket = async (ticketObjectId, customerId) => {
  const { data } = await http.post(
    `/support/${encodeURIComponent(ticketObjectId)}/close`,
    { customerId },
  );
  if (data?.status !== "CLOSED") {
    throw new Error(data?.message || "Ticket was not closed");
  }
  return data;
};

// reopenTicket
exports.reopenTicket = async (ticketObjectId, { customerId, reason }) => {
  const { data } = await http.post(
    `/support/${encodeURIComponent(ticketObjectId)}/reopen`,
    { customerId, reason },
  );
  if (data?.success === false || data?.status === "CLOSED") {
    throw new Error(data?.message || "Ticket was not reopened");
  }
  return data;
};
