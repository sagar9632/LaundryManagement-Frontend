
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    Plus,
    Trash2,
    UserPlus,
    X,
    UserRound,
    Shirt,
    Receipt,
    CreditCard,
    CalendarDays,
    Save,
    LoaderCircle,
    CheckCircle2
} from "lucide-react";

import api from "../../services/api";
import "./CreateOrder.css";

const today = () => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

const addDays = (days) => {
    const date = new Date();
    date.setDate(date.getDate() + days);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
};

const newItem = () => ({
    rowId: `${Date.now()}-${Math.random()}`,
    service_id: "",
    billing_type: "",
    quantity: "1",
    weight_kg: "",
    item_name: "",
    item_notes: ""
});

const money = (value) =>
    new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2
    }).format(Number(value) || 0);

export default function CreateOrder() {
    const navigate = useNavigate();

    const [customers, setCustomers] = useState([]);
    const [services, setServices] = useState([]);

    const [loadingData, setLoadingData] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState(null);

    const [customerId, setCustomerId] = useState("");

    const [showCustomerModal, setShowCustomerModal] = useState(false);
    const [customerSaving, setCustomerSaving] = useState(false);
    const [customerError, setCustomerError] = useState("");

    const [customerForm, setCustomerForm] = useState({
        name: "",
        mobile: "",
        email: "",
        address: "",
        notes: ""
    });
    const [expectedDelivery, setExpectedDelivery] = useState(addDays(2));
    const [notes, setNotes] = useState("");

    const [items, setItems] = useState([newItem()]);

    const [discountType, setDiscountType] = useState("NONE");
    const [discountValue, setDiscountValue] = useState("0");

    const [gstEnabled, setGstEnabled] = useState(false);
    const [taxRate, setTaxRate] = useState("0");
    const [supplyType, setSupplyType] = useState("INTRA_STATE");

    const [advanceAmount, setAdvanceAmount] = useState("0");
    const [paymentMethod, setPaymentMethod] = useState("CASH");
    const [transactionReference, setTransactionReference] = useState("");

    // Load customers and services
    useEffect(() => {
        const controller = new AbortController();

        const loadData = async () => {
            try {
                setLoadingData(true);
                setError("");

                const [customerResponse, serviceResponse] =
                    await Promise.all([
                        api.get("/customers", {
                            signal: controller.signal
                        }),
                        api.get("/services", {
                            signal: controller.signal
                        })
                    ]);

                if (controller.signal.aborted) return;

                setCustomers(customerResponse.data?.data || []);
                setServices(serviceResponse.data?.data || []);

            } catch (err) {
                if (err.code === "ERR_CANCELED") return;

                setError(
                    err.response?.data?.message ||
                    "Unable to load customers and services."
                );
            } finally {
                if (!controller.signal.aborted) {
                    setLoadingData(false);
                }
            }
        };

        loadData();

        return () => controller.abort();
    }, []);

    // Find selected customer
    const selectedCustomer = customers.find(
        (customer) => String(customer.id) === String(customerId)
    );

    const handleCustomerInput = (e) => {
        const { name, value } = e.target;

        setCustomerForm((current) => ({
            ...current,
            [name]: value
        }));
    };

    const handleAddCustomer = async (e) => {
        e.preventDefault();
        setCustomerError("");

        const name = customerForm.name.trim();
        const mobile = customerForm.mobile.trim();

        if (!name) {
            setCustomerError("Please enter customer name.");
            return;
        }

        if (!mobile) {
            setCustomerError("Please enter mobile number.");
            return;
        }

        try {
            setCustomerSaving(true);

            const response = await api.post("/customers", {
                name,
                mobile,
                email: customerForm.email.trim() || null,
                address: customerForm.address.trim() || null,
                notes: customerForm.notes.trim() || null
            });

            if (!response.data?.success || !response.data?.data) {
                throw new Error(
                    response.data?.message || "Unable to create customer."
                );
            }

            const newCustomer = response.data.data;

            // Update customer dropdown
            setCustomers((current) => [
                newCustomer,
                ...current.filter(
                    (customer) => customer.id !== newCustomer.id
                )
            ]);

            // Automatically select newly created customer
            setCustomerId(String(newCustomer.id));

            // Reset and close modal
            setCustomerForm({
                name: "",
                mobile: "",
                email: "",
                address: "",
                notes: ""
            });

            setShowCustomerModal(false);
            setCustomerError("");

        } catch (err) {
            setCustomerError(
                err.response?.data?.message ||
                err.message ||
                "Unable to save customer."
            );
        } finally {
            setCustomerSaving(false);
        }
    };

    // Calculate line totals for preview only
    const subtotal = useMemo(() => {
        return items.reduce((total, item) => {
            const service = services.find(
                (entry) => String(entry.id) === String(item.service_id)
            );

            const rate = service?.rates?.find(
                (entry) =>
                    entry.billing_type === item.billing_type
            );

            if (!rate) return total;

            const unitRate = Number(rate.rate) || 0;

            const lineTotal =
                item.billing_type === "KG"
                    ? unitRate * (Number(item.weight_kg) || 0)
                    : unitRate * (Number(item.quantity) || 0);

            return total + lineTotal;
        }, 0);
    }, [items, services]);

    const updateItem = (rowId, field, value) => {
        setItems((current) =>
            current.map((item) =>
                item.rowId === rowId
                    ? { ...item, [field]: value }
                    : item
            )
        );
    };

    const handleServiceChange = (rowId, serviceId) => {
        const service = services.find(
            (entry) => String(entry.id) === String(serviceId)
        );

        const firstRate = service?.rates?.[0];

        setItems((current) =>
            current.map((item) =>
                item.rowId === rowId
                    ? {
                        ...item,
                        service_id: serviceId,
                        billing_type: firstRate?.billing_type || "",
                        quantity: "1",
                        weight_kg: "",
                        item_name: service?.service_name || ""
                    }
                    : item
            )
        );
    };

    const handleBillingTypeChange = (rowId, billingType) => {
        updateItem(rowId, "billing_type", billingType);

        setItems((current) =>
            current.map((item) =>
                item.rowId === rowId
                    ? {
                        ...item,
                        billing_type: billingType,
                        quantity: "1",
                        weight_kg: ""
                    }
                    : item
            )
        );
    };

    const addItem = () => {
        setItems((current) => [...current, newItem()]);
    };

    const removeItem = (rowId) => {
        if (items.length === 1) {
            setError("At least one order item is required.");
            return;
        }

        setItems((current) =>
            current.filter((item) => item.rowId !== rowId)
        );

        setError("");
    };

    const validateForm = () => {
        if (!customerId) {
            return "Please select a customer.";
        }

        if (!expectedDelivery) {
            return "Please select expected delivery date.";
        }

        if (expectedDelivery < today()) {
            return "Delivery date cannot be in the past.";
        }

        if (items.length === 0) {
            return "Please add at least one service.";
        }

        for (let index = 0; index < items.length; index++) {
            const item = items[index];

            if (!item.service_id) {
                return `Please select a service in item ${index + 1}.`;
            }

            if (!item.billing_type) {
                return `Please select billing type in item ${index + 1}.`;
            }

            const service = services.find(
                (entry) => String(entry.id) === String(item.service_id)
            );

            const rate = service?.rates?.find(
                (entry) => entry.billing_type === item.billing_type
            );

            if (!rate) {
                return `No active ${item.billing_type} rate found for item ${index + 1}.`;
            }

            if (item.billing_type === "ITEM") {
                if (!Number.isFinite(Number(item.quantity)) ||
                    Number(item.quantity) <= 0) {
                    return `Enter a valid quantity for item ${index + 1}.`;
                }
            }

            if (item.billing_type === "KG") {
                if (!Number.isFinite(Number(item.weight_kg)) ||
                    Number(item.weight_kg) <= 0) {
                    return `Enter a valid weight for item ${index + 1}.`;
                }
            }
        }

        const discount = Number(discountValue);

        if (!Number.isFinite(discount) || discount < 0) {
            return "Enter a valid discount value.";
        }

        if (discountType === "PERCENT" && discount > 100) {
            return "Percentage discount cannot exceed 100%.";
        }

        if (gstEnabled) {
            const tax = Number(taxRate);

            if (!Number.isFinite(tax) || tax < 0 || tax > 100) {
                return "Enter a valid GST rate between 0 and 100.";
            }
        }

        const advance = Number(advanceAmount);

        if (!Number.isFinite(advance) || advance < 0) {
            return "Enter a valid advance payment amount.";
        }

        return "";
    };

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError("");

        const validationError = validateForm();

        if (validationError) {
            setError(validationError);
            return;
        }

        const payload = {
            customer_id: Number(customerId),
            expected_delivery: expectedDelivery,
            notes: notes.trim(),

            items: items.map((item) => ({
                service_id: Number(item.service_id),
                billing_type: item.billing_type,

                ...(item.billing_type === "ITEM"
                    ? { quantity: Number(item.quantity) }
                    : { weight_kg: Number(item.weight_kg) }),

                item_name: item.item_name.trim(),
                item_notes: item.item_notes.trim()
            })),

            discount: {
                type: discountType,
                value: discountType === "NONE"
                    ? 0
                    : Number(discountValue)
            },

            gst: {
                enabled: gstEnabled,
                rate: gstEnabled ? Number(taxRate) : 0,
                supply_type: supplyType
            },

            ...(Number(advanceAmount) > 0 && {
                initial_payment: {
                    amount: Number(advanceAmount),
                    payment_method: paymentMethod,
                    transaction_reference: transactionReference.trim()
                }
            })
        };

        try {
            setSaving(true);

            const response = await api.post("/orders", payload);

            if (!response.data?.success) {
                throw new Error(
                    response.data?.message || "Order creation failed."
                );
            }

            const result = response.data.data || {};

            setSuccess({
                invoiceNo: result.invoice_no,
                orderId: result.order_id,
                billing: result.billing
            });

        } catch (err) {
            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to create order."
            );
        } finally {
            setSaving(false);
        }
    };

    if (loadingData) {
        return (
            <div className="create-order-loading">
                <LoaderCircle className="create-order-spin" size={28} />
                <span>Loading customers and services...</span>
            </div>
        );
    }

    if (success) {
        return (
            <div className="order-success-page">
                <div className="order-success-card">
                    <div className="order-success-icon">
                        <CheckCircle2 size={38} />
                    </div>

                    <h2>Order Created Successfully!</h2>

                    <p>Your new laundry order has been saved.</p>

                    <div className="success-invoice">
                        <span>Invoice Number</span>
                        <strong>{success.invoiceNo || "Generated"}</strong>
                    </div>

                    <div className="success-actions">
                        <button
                            type="button"
                            className="create-order-secondary"
                            onClick={() => navigate("/orders")}
                        >
                            View Orders
                        </button>

                        <button
                            type="button"
                            className="create-order-primary"
                            onClick={() => window.location.reload()}
                        >
                            Create Another Order
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="create-order-page">

            {/* HEADER */}
            <div className="create-order-header">

                <div className="create-order-heading">
                    <button
                        type="button"
                        className="back-button"
                        onClick={() => navigate("/orders")}
                    >
                        <ArrowLeft size={18} />
                    </button>

                    <div>
                        <h1>Create New Order</h1>
                        <p>Create an invoice for your customer.</p>
                    </div>
                </div>

                <div className="create-order-header-icon">
                    <Receipt size={22} />
                </div>

            </div>

            <form onSubmit={handleSubmit} className="create-order-form">

                {/* CUSTOMER DETAILS */}
                <section className="create-order-card">

                    <div className="create-section-heading">
                        <div className="create-section-icon">
                            <UserRound size={19} />
                        </div>

                        <div>
                            <h3>Customer Details</h3>
                            <p>Select customer for this order.</p>
                        </div>
                    </div>

                    <div className="create-form-grid">

                        <div className="create-field">
                            <label>
                                Select Customer <span>*</span>
                            </label>

                            <div className="customer-select-row">
                                <select
                                    value={customerId}
                                    onChange={(e) => setCustomerId(e.target.value)}
                                    required
                                >
                                    <option value="">Choose customer</option>

                                    {customers.map((customer) => (
                                        <option key={customer.id} value={customer.id}>
                                            {customer.name} - {customer.mobile}
                                        </option>
                                    ))}
                                </select>

                                <button
                                    type="button"
                                    className="add-customer-btn"
                                    onClick={() => {
                                        setCustomerError("");
                                        setShowCustomerModal(true);
                                    }}
                                >
                                    <UserPlus size={17} />
                                    Add Customer
                                </button>
                            </div>

                            {customers.length === 0 && (
                                <small className="field-hint">
                                    No customers found. Add a new customer.
                                </small>
                            )}
                        </div>

                        <div className="create-field">
                            <label>
                                Expected Delivery <span>*</span>
                            </label>

                            <div className="field-with-icon">
                                <CalendarDays size={17} />

                                <input
                                    type="date"
                                    min={today()}
                                    value={expectedDelivery}
                                    onChange={(e) =>
                                        setExpectedDelivery(e.target.value)
                                    }
                                    required
                                />
                            </div>
                        </div>

                    </div>

                    {selectedCustomer && (
                        <div className="selected-customer-info">
                            <div className="customer-info-avatar">
                                <UserRound size={20} />
                            </div>

                            <div>
                                <strong>{selectedCustomer.name}</strong>
                                <span>{selectedCustomer.mobile}</span>
                            </div>

                            {selectedCustomer.email && (
                                <small>{selectedCustomer.email}</small>
                            )}
                        </div>
                    )}

                </section>

                {/* ORDER ITEMS */}
                <section className="create-order-card">

                    <div className="create-section-heading create-items-heading">
                        <div className="create-section-icon">
                            <Shirt size={19} />
                        </div>

                        <div>
                            <h3>Order Items</h3>
                            <p>Add services and their billing details.</p>
                        </div>

                        <button
                            type="button"
                            className="add-order-item-btn"
                            onClick={addItem}
                        >
                            <Plus size={17} />
                            Add Item
                        </button>
                    </div>

                    <div className="order-items-list">

                        {items.map((item, index) => {
                            const service = services.find(
                                (entry) =>
                                    String(entry.id) === String(item.service_id)
                            );

                            const availableRates = service?.rates || [];

                            const selectedRate = availableRates.find(
                                (rate) =>
                                    rate.billing_type === item.billing_type
                            );

                            const rateValue = Number(selectedRate?.rate) || 0;

                            const lineTotal =
                                item.billing_type === "KG"
                                    ? rateValue * (Number(item.weight_kg) || 0)
                                    : rateValue * (Number(item.quantity) || 0);

                            return (
                                <div className="order-item-row" key={item.rowId}>

                                    <div className="order-item-top">
                                        <strong>Item {index + 1}</strong>

                                        <button
                                            type="button"
                                            className="remove-order-item"
                                            onClick={() => removeItem(item.rowId)}
                                            title="Remove item"
                                        >
                                            <Trash2 size={17} />
                                        </button>
                                    </div>

                                    <div className="order-item-fields">

                                        <div className="create-field">
                                            <label>Service <span>*</span></label>

                                            <select
                                                value={item.service_id}
                                                onChange={(e) =>
                                                    handleServiceChange(
                                                        item.rowId,
                                                        e.target.value
                                                    )
                                                }
                                                required
                                            >
                                                <option value="">
                                                    Select service
                                                </option>

                                                {services.map((entry) => (
                                                    <option
                                                        key={entry.id}
                                                        value={entry.id}
                                                    >
                                                        {entry.service_name}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="create-field">
                                            <label>Billing Type <span>*</span></label>

                                            <select
                                                value={item.billing_type}
                                                onChange={(e) =>
                                                    handleBillingTypeChange(
                                                        item.rowId,
                                                        e.target.value
                                                    )
                                                }
                                                disabled={!service}
                                                required
                                            >
                                                <option value="">
                                                    Select type
                                                </option>

                                                {availableRates.map((rate) => (
                                                    <option
                                                        key={rate.billing_type}
                                                        value={rate.billing_type}
                                                    >
                                                        {rate.billing_type}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        {item.billing_type === "ITEM" && (
                                            <div className="create-field">
                                                <label>Quantity <span>*</span></label>

                                                <input
                                                    type="number"
                                                    min="0.01"
                                                    step="0.01"
                                                    value={item.quantity}
                                                    onChange={(e) =>
                                                        updateItem(
                                                            item.rowId,
                                                            "quantity",
                                                            e.target.value
                                                        )
                                                    }
                                                    required
                                                />
                                            </div>
                                        )}

                                        {item.billing_type === "KG" && (
                                            <div className="create-field">
                                                <label>Weight (KG) <span>*</span></label>

                                                <input
                                                    type="number"
                                                    min="0.001"
                                                    step="0.001"
                                                    placeholder="Enter weight"
                                                    value={item.weight_kg}
                                                    onChange={(e) =>
                                                        updateItem(
                                                            item.rowId,
                                                            "weight_kg",
                                                            e.target.value
                                                        )
                                                    }
                                                    required
                                                />
                                            </div>
                                        )}

                                        <div className="create-field">
                                            <label>Rate</label>

                                            <div className="readonly-rate">
                                                {selectedRate
                                                    ? money(rateValue)
                                                    : "—"}
                                            </div>
                                        </div>

                                        <div className="create-field">
                                            <label>Line Total</label>

                                            <div className="readonly-rate line-total">
                                                {money(lineTotal)}
                                            </div>
                                        </div>

                                    </div>

                                    <div className="order-item-extra">
                                        <div className="create-field">
                                            <label>Item Name (Optional)</label>

                                            <input
                                                type="text"
                                                placeholder="e.g. Shirt, Jeans, Bedsheet"
                                                value={item.item_name}
                                                onChange={(e) =>
                                                    updateItem(
                                                        item.rowId,
                                                        "item_name",
                                                        e.target.value
                                                    )
                                                }
                                            />
                                        </div>

                                        <div className="create-field">
                                            <label>Item Notes (Optional)</label>

                                            <input
                                                type="text"
                                                placeholder="Special instructions"
                                                value={item.item_notes}
                                                onChange={(e) =>
                                                    updateItem(
                                                        item.rowId,
                                                        "item_notes",
                                                        e.target.value
                                                    )
                                                }
                                            />
                                        </div>
                                    </div>

                                </div>
                            );
                        })}

                    </div>

                </section>

                {/* DISCOUNT AND GST */}
                <section className="create-order-card">

                    <div className="create-section-heading">
                        <div className="create-section-icon">
                            <Receipt size={19} />
                        </div>

                        <div>
                            <h3>Discount & Tax</h3>
                            <p>Configure discount and GST for this invoice.</p>
                        </div>
                    </div>

                    <div className="create-form-grid">

                        <div className="create-field">
                            <label>Discount Type</label>

                            <select
                                value={discountType}
                                onChange={(e) => setDiscountType(e.target.value)}
                            >
                                <option value="NONE">No Discount</option>
                                <option value="PERCENT">Percentage (%)</option>
                                <option value="FIXED">Fixed Amount (₹)</option>
                            </select>
                        </div>

                        {discountType !== "NONE" && (
                            <div className="create-field">
                                <label>
                                    Discount Value ({discountType === "PERCENT" ? "%" : "₹"})
                                </label>

                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={discountValue}
                                    onChange={(e) =>
                                        setDiscountValue(e.target.value)
                                    }
                                />
                            </div>
                        )}

                    </div>

                    <div className="gst-toggle-row">
                        <div>
                            <strong>Apply GST</strong>
                            <span>Enable tax calculation for this invoice.</span>
                        </div>

                        <label className="toggle-switch">
                            <input
                                type="checkbox"
                                checked={gstEnabled}
                                onChange={(e) => setGstEnabled(e.target.checked)}
                            />
                            <span></span>
                        </label>
                    </div>

                    {gstEnabled && (
                        <div className="create-form-grid gst-fields">

                            <div className="create-field">
                                <label>GST Rate (%)</label>

                                <input
                                    type="number"
                                    min="0"
                                    max="100"
                                    step="0.01"
                                    value={taxRate}
                                    onChange={(e) => setTaxRate(e.target.value)}
                                />
                            </div>

                            <div className="create-field">
                                <label>Supply Type</label>

                                <select
                                    value={supplyType}
                                    onChange={(e) => setSupplyType(e.target.value)}
                                >
                                    <option value="INTRA_STATE">
                                        Intra State (CGST + SGST)
                                    </option>

                                    <option value="INTER_STATE">
                                        Inter State (IGST)
                                    </option>
                                </select>
                            </div>

                        </div>
                    )}

                </section>

                {/* ADVANCE PAYMENT */}
                <section className="create-order-card">

                    <div className="create-section-heading">
                        <div className="create-section-icon">
                            <CreditCard size={19} />
                        </div>

                        <div>
                            <h3>Advance Payment</h3>
                            <p>Optional payment received at order creation.</p>
                        </div>
                    </div>

                    <div className="create-form-grid">

                        <div className="create-field">
                            <label>Advance Amount (₹)</label>

                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={advanceAmount}
                                onChange={(e) =>
                                    setAdvanceAmount(e.target.value)
                                }
                            />
                        </div>

                        {Number(advanceAmount) > 0 && (
                            <>
                                <div className="create-field">
                                    <label>Payment Method</label>

                                    <select
                                        value={paymentMethod}
                                        onChange={(e) =>
                                            setPaymentMethod(e.target.value)
                                        }
                                    >
                                        <option value="CASH">Cash</option>
                                        <option value="UPI">UPI</option>
                                        <option value="CARD">Card</option>
                                        <option value="BANK_TRANSFER">
                                            Bank Transfer
                                        </option>
                                        <option value="OTHER">Other</option>
                                    </select>
                                </div>

                                <div className="create-field">
                                    <label>Transaction Reference</label>

                                    <input
                                        type="text"
                                        placeholder="Optional transaction ID"
                                        value={transactionReference}
                                        onChange={(e) =>
                                            setTransactionReference(e.target.value)
                                        }
                                    />
                                </div>
                            </>
                        )}

                    </div>

                </section>

                {/* NOTES */}
                <section className="create-order-card">

                    <div className="create-field">
                        <label>Order Notes (Optional)</label>

                        <textarea
                            rows="3"
                            placeholder="Enter any special instructions for this order..."
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                        />
                    </div>

                </section>

                {/* SUMMARY */}
                <section className="create-order-summary">

                    <div>
                        <span>Items</span>
                        <strong>{items.length}</strong>
                    </div>

                    <div>
                        <span>Subtotal (Preview)</span>
                        <strong>{money(subtotal)}</strong>
                    </div>

                    <small>
                        Final discount, GST, total and advance validation
                        are calculated by the server using the current rates.
                    </small>

                </section>

                {error && (
                    <div className="create-order-error">
                        {error}
                    </div>
                )}

                {/* ACTIONS */}
                <div className="create-order-actions">

                    <button
                        type="button"
                        className="create-order-secondary"
                        onClick={() => navigate("/orders")}
                        disabled={saving}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className="create-order-primary"
                        disabled={saving || customers.length === 0 || services.length === 0}
                    >
                        {saving ? (
                            <>
                                <LoaderCircle
                                    size={18}
                                    className="create-order-spin"
                                />
                                Creating Order...
                            </>
                        ) : (
                            <>
                                <Save size={18} />
                                Create Order
                            </>
                        )}
                    </button>

                </div>

            </form>
            {/* ADD CUSTOMER MODAL */}
            {showCustomerModal && (
                <div className="customer-modal-overlay">
                    <div className="customer-modal">

                        <div className="customer-modal-header">
                            <div>
                                <h2>Add New Customer</h2>
                                <p>Enter customer details to continue.</p>
                            </div>

                            <button
                                type="button"
                                className="customer-modal-close"
                                onClick={() => {
                                    setShowCustomerModal(false);
                                    setCustomerError("");
                                }}
                                disabled={customerSaving}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <form onSubmit={handleAddCustomer}>

                            <div className="customer-modal-body">

                                <div className="create-field">
                                    <label>
                                        Customer Name <span>*</span>
                                    </label>

                                    <input
                                        type="text"
                                        name="name"
                                        placeholder="Enter customer name"
                                        value={customerForm.name}
                                        onChange={handleCustomerInput}
                                        maxLength={150}
                                        required
                                    />
                                </div>

                                <div className="create-field">
                                    <label>
                                        Mobile Number <span>*</span>
                                    </label>

                                    <input
                                        type="tel"
                                        name="mobile"
                                        placeholder="Enter mobile number"
                                        value={customerForm.mobile}
                                        onChange={handleCustomerInput}
                                        maxLength={20}
                                        required
                                    />
                                </div>

                                <div className="create-field">
                                    <label>Email Address</label>

                                    <input
                                        type="email"
                                        name="email"
                                        placeholder="Enter email address"
                                        value={customerForm.email}
                                        onChange={handleCustomerInput}
                                        maxLength={150}
                                    />
                                </div>

                                <div className="create-field">
                                    <label>Address</label>

                                    <textarea
                                        name="address"
                                        rows="2"
                                        placeholder="Enter customer address"
                                        value={customerForm.address}
                                        onChange={handleCustomerInput}
                                    />
                                </div>

                                <div className="create-field">
                                    <label>Notes</label>

                                    <textarea
                                        name="notes"
                                        rows="2"
                                        placeholder="Additional customer notes"
                                        value={customerForm.notes}
                                        onChange={handleCustomerInput}
                                    />
                                </div>

                                {customerError && (
                                    <div className="create-order-error">
                                        {customerError}
                                    </div>
                                )}

                            </div>

                            <div className="customer-modal-actions">

                                <button
                                    type="button"
                                    className="create-order-secondary"
                                    onClick={() => {
                                        setShowCustomerModal(false);
                                        setCustomerError("");
                                    }}
                                    disabled={customerSaving}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="create-order-primary"
                                    disabled={customerSaving}
                                >
                                    {customerSaving ? (
                                        <>
                                            <LoaderCircle
                                                size={17}
                                                className="create-order-spin"
                                            />
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <Save size={17} />
                                            Save Customer
                                        </>
                                    )}
                                </button>

                            </div>

                        </form>

                    </div>
                </div>
            )}

        </div>
    );
}
