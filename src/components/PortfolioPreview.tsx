import React from 'react';

type PortfolioPreviewProps = {
  htmlContent: string;
};

const PortfolioPreview: React.FC<PortfolioPreviewProps> = ({ htmlContent }) => {
  return (
    <div className="h-full overflow-hidden rounded-[28px] border border-slate-200 bg-white shadow-[0_28px_90px_rgba(15,23,42,0.10)]">
      <iframe
        title="Portfolio Preview"
        srcDoc={htmlContent}
        sandbox=""
        referrerPolicy="no-referrer"
        className="h-full w-full border-none bg-white"
      />
    </div>
  );
};

export default PortfolioPreview;
