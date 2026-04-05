import React from 'react';
import './RepairTracker.css';

const RepairTracker = ({ status }) => {
  const steps = [
    { key: 'pending', label: 'Request Submitted' },
    { key: 'price_proposed', label: 'Technician Proposed Price' },
    { key: 'approved_by_user', label: 'Repair Accepted' },
    { key: 'in_progress', label: 'Repair In Progress' },
    { key: 'repair_completed', label: 'Repair Completed' },
    { key: 'paid', label: 'Payment Completed' }
  ];

  const statusOrder = ['pending', 'price_proposed', 'approved_by_user', 'in_progress', 'repair_completed', 'awaiting_payment', 'paid', 'closed'];
  const currentIndex = statusOrder.indexOf(status);

  const isStepCompleted = (stepKey) => {
    const stepIndex = statusOrder.indexOf(stepKey);
    return stepIndex <= currentIndex;
  };

  return (
    <div className="repair-tracker">
      <div className="tracker-steps">
        {steps.map((step, index) => (
          <div key={step.key} className="tracker-step-wrapper">
            <div className={`tracker-step ${isStepCompleted(step.key) ? 'completed' : ''}`}>
              <div className="step-circle">
                {isStepCompleted(step.key) ? '✓' : index + 1}
              </div>
              <div className="step-label">{step.label}</div>
            </div>
            {index < steps.length - 1 && (
              <div className={`step-line ${isStepCompleted(steps[index + 1].key) ? 'completed' : ''}`} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default RepairTracker;
