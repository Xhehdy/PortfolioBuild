import React, { useMemo } from 'react';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { getTemplateById } from '@/templates/registry';
import { Card } from '@/components/ui/card';

const PortfolioPreview: React.FC = () => {
  const { data, activeTemplate } = usePortfolioStore();

  const htmlContent = useMemo(() => {
    return getTemplateById(activeTemplate).render(data);
  }, [data, activeTemplate]);

  return (
    <Card className="h-full flex-1 bg-white rounded-xl overflow-hidden shadow-2xl relative border-none">
      <iframe
        title="Portfolio Preview"
        srcDoc={htmlContent}
        sandbox=""
        referrerPolicy="no-referrer"
        className="w-full h-full border-none"
      />
    </Card>
  );
};

export default PortfolioPreview;
