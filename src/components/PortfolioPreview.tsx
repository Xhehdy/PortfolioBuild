import React, { useMemo } from 'react';
import { usePortfolioStore } from '@/store/usePortfolioStore';
import { ClassicTemplate } from '@/templates/ClassicTemplate';
import { ModernTemplate } from '@/templates/ModernTemplate';
import { MinimalTemplate } from '@/templates/MinimalTemplate';
import { Card } from '@/components/ui/card';

const PortfolioPreview: React.FC = () => {
  const { data, activeTemplate } = usePortfolioStore();

  const htmlContent = useMemo(() => {
    switch (activeTemplate) {
      case 'modern':
        return ModernTemplate(data);
      case 'minimal':
        return MinimalTemplate(data);
      case 'classic':
      default:
        return ClassicTemplate(data);
    }
  }, [data, activeTemplate]);

  return (
    <Card className="flex-1 bg-white rounded-xl overflow-hidden shadow-2xl relative border-none">
      <iframe
        title="Portfolio Preview"
        srcDoc={htmlContent}
        className="w-full h-full border-none"
      />
    </Card>
  );
};

export default PortfolioPreview;
